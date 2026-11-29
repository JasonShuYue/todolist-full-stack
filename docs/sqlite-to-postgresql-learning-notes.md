# 从 SQLite 到 PostgreSQL：这次迁移的学习笔记

记录日期：2026-10-21。面向前端转全栈，结合本项目实际操作复盘。

## 1. 我们究竟完成了什么？

我们把**本机 SQLite 中的用户和 Todo，复制到了本机 PostgreSQL**，让同一套后端 API 能连接 PostgreSQL，并验证了登录、Todo 增删改查和数据持久化。

本地阶段已经完成：

- 原 SQLite 中有 3 个用户、3 条 Todo；导入后独立 PostgreSQL Client 查询到相同数量。
- SQLite 和 PostgreSQL 各自通过现有的 36 个后端测试，TypeScript 检查通过。
- 用迁移前已有的账号登录成功，原有 Todo 可见。
- 创建、修改、完成和删除验收 Todo 均正常，刷新页面后结果仍保留。

这是一次**本地迁移演练**。线上仍使用 SQLite，CI 和生产部署仍走原有 SQLite 路径。PostgreSQL 的 Client 生成、测试命令以及 CI 配置还需要后续整理。

整个过程可以分成四件事：

```text
建好新库的表 → 把旧数据搬过去 → 让 API 连接新库 → 验证功能
```

每件事都要单独验证。表建好了，不代表数据已经搬过来；数据搬过来了，也不代表 API 已经改连新库。

## 2. 从前端角度理解：这次改的是哪一层？

原来的请求链路：

```text
React 页面
  → HTTP 请求 /api/...
  → Express 路由：接收参数、校验登录和权限
  → service：查询、创建、修改业务数据
  → Prisma Client + SQLite 适配器
  → SQLite 数据库文件
```

演练后的 PostgreSQL 链路：

```text
React 页面
  → 同样的 HTTP 请求 /api/...
  → 同样的 Express 路由与 service
  → PostgreSQL Prisma Client + PostgreSQL 适配器
  → 网络连接本机 PostgreSQL 服务
  → todo_app_lab 数据库
```

前端主要关心 API 的地址、参数和响应结构。后端把数据库访问集中在 [prisma.ts](../server/src/lib/prisma.ts)，因此这次可以保留前端接口和大部分业务代码，只调整数据库连接入口。

但 Prisma 不能保证不同数据库的行为完全相同。例如大小写搜索、排序、类型和约束行为可能有差异，所以仍要跑测试。这次通过的是**已有测试覆盖的行为**。

## 3. SQLite 和 PostgreSQL 有什么不同？

| 对比项           | SQLite                     | PostgreSQL                      |
| ------------- | -------------------------- | ------------------------------- |
| 数据放在哪里        | 一个数据库文件，例如 `server/dev.db` | 由 PostgreSQL 服务管理的数据目录          |
| 应用如何连接        | 通过驱动访问文件                   | 通过地址、端口、账号连接服务                  |
| 本项目的连接地址      | `file:./dev.db`            | `postgresql://账号:密码@主机:端口/数据库名` |
| 是否需要单独启动数据库服务 | 不需要                        | 需要，这次使用 Docker 容器运行             |
| 适合当前项目吗       | 适合单服务器、小型应用                | 也适合，本次主要用于学习迁移和数据库服务            |

SQLite 并不是“玩具数据库”。当前项目使用它是合理的。学习 PostgreSQL 的价值，是掌握另一种常见数据库的连接、结构变更、数据迁移和验证方式，不是为了证明 SQLite 必须被替换。

PostgreSQL 的数据库文件格式与 SQLite 不同，不能把 `dev.db` 直接挂进去就完成迁移。我们实际搬的是**表中的记录**。

## 4. 先分清环境：容器、数据库、表是三个层级

这次的本地数据库容器叫 `todo-pg-lab`。一个 PostgreSQL 服务可以包含多个独立数据库，一个数据库里又有多张表。

```text
Mac
├─ server/dev.db                 原来的 SQLite 数据
└─ Docker 容器 todo-pg-lab
   └─ PostgreSQL 服务
      ├─ todo_prisma_lab          单表建模、开发迁移练习
      ├─ todo_pg_deploy_lab       在空库应用已有迁移的练习
      ├─ todo_app_lab             完整项目模型 + 从 SQLite 导入的数据
      │  ├─ User
      │  ├─ Todo
      │  └─ _prisma_migrations
      └─ todo_test_lab            自动测试专用库
         ├─ User
         ├─ Todo
         └─ _prisma_migrations
```

本机通过 `127.0.0.1:5433` 连接容器内的 PostgreSQL `5432` 端口。可以理解为 Docker 把 Mac 的一个入口转发给容器内的数据库服务。

`todo_app_lab` 和 `todo_test_lab` 的表结构相同，但数据独立。自动测试中的 `beforeEach` 会删除 Todo 和 User，再创建测试数据，所以测试必须连接 `todo_test_lab`。

测试通过后，测试库不一定仍然为空；“空库”是首次运行测试前确认过的状态。

## 5. Prisma 里的几个名字，分别负责什么？

可以借助前端经验理解，但要记住这些概念的职责不同。

| 概念 | 通俗理解 | 本项目中的例子 |
| --- | --- | --- |
| schema | 描述数据长什么样，类似模型定义，但还包含数据库规则 | `User`、`Todo`、字段类型、默认值、外键 |
| migration | 数据库结构的版本变更脚本 | 创建表、增加 `priority` 字段 |
| Prisma config | 告诉 CLI 使用哪份 schema、迁移目录和连接地址 | `prisma.postgres-app-lab.config.ts` |
| Prisma Client | 根据 schema 生成的查询工具，像带类型的数据库 SDK | `prisma.todo.findMany()` |
| adapter / 驱动 | 负责把 Client 的数据库操作连接到具体数据库 | SQLite 用 `PrismaBetterSqlite3`，PostgreSQL 用 `PrismaPg` 和 `pg` |
| `DATABASE_URL` | 告诉程序连接哪一个数据库 | 地址末尾的 `/todo_app_lab` 决定具体库 |

项目这次涉及三套配置：

| 用途 | 配置 | schema | 迁移目录 |
| --- | --- | --- | --- |
| 原有 SQLite | `server/prisma.config.ts` | `server/prisma/schema.prisma` | `server/prisma/migrations/` |
| PostgreSQL 单表练习 | `server/prisma.postgres-lab.config.ts` | `server/prisma/postgres-lab.prisma` | `server/prisma/postgres-lab-migrations/` |
| PostgreSQL 完整项目演练 | `server/prisma.postgres-app-lab.config.ts` | `server/prisma/postgres-app-lab.prisma` | `server/prisma/postgres-app-lab-migrations/` |

保留独立目录，是为了让 PostgreSQL 练习不覆盖已有 SQLite 迁移历史。不同数据库的 SQL 不一定通用，不能直接把 SQLite 的迁移文件当作 PostgreSQL 的迁移执行。

### 为什么本地演练产生了这么多文件？哪些要保留？

我们分两轮练习：第一轮只用 `PracticeTodo` 理解建表、加字段和部署迁移；第二轮才处理完整 `User`、`Todo` 模型和数据搬迁。第二轮重新建立完整模型的初始迁移，没有接着使用第一轮的练习表，所以有两套 PostgreSQL 文件。

截图中的新增文件可以逐项对应：

| 文件（路径相对 `server/`） | 从哪一步产生、负责什么 | 后续建议 |
| --- | --- | --- |
| `prisma.postgres-lab.config.ts` | 第一轮准备的 CLI 配置，指定单表模型和迁移目录 | 单表练习结束后可清理 |
| `prisma/postgres-lab.prisma` | 第一轮编写的 `PracticeTodo` 模型 | 单表练习结束后可清理 |
| `prisma/postgres-lab-migrations/20261018033400_init_practice/migration.sql` | 第一次开发迁移生成，创建练习表 | 随单表练习目录一起清理或保留 |
| `prisma/postgres-lab-migrations/20261018034934_add_priority/migration.sql` | 第二次开发迁移生成，给练习表增加优先级 | 随单表练习目录一起清理或保留 |
| `prisma/postgres-lab-migrations/migration_lock.toml` | Prisma 管理的文件，记录这套迁移使用 PostgreSQL | 随对应迁移目录一起处理 |
| `prisma.postgres-app-lab.config.ts` | 第二轮准备的 CLI 配置，指定完整项目模型和迁移目录 | 保留，生成 Client 和部署迁移会用到 |
| `prisma/postgres-app-lab.prisma` | 第二轮编写的完整 `User`、`Todo` 模型 | 保留，是 PostgreSQL Client 的生成依据 |
| `prisma/postgres-app-lab-migrations/20261018040643_init_app/migration.sql` | 完整项目开发迁移生成，创建用户、Todo、索引和外键 | 保留，用于在新环境和测试库重建表结构 |
| `prisma/postgres-app-lab-migrations/migration_lock.toml` | 记录完整项目迁移使用 PostgreSQL | 随完整项目迁移目录保留 |

仓库中另外新增的本篇学习笔记属于复盘资料，建议保留。编辑器显示的 `U` 表示文件尚未被 Git 跟踪，不代表文件有错误，也不代表都必须提交。

当前 API 使用的是完整项目的 `postgres-app-client`，不依赖单表练习这一组。因此，若要精简仓库，可以清理单表练习的配置、schema 和整个迁移目录；本文记录的是建议，截至本次复盘并未删除这些文件。

**删除本地模型或迁移文件，不会自动删除 Docker 中的数据库和表。** 文件是模型与变更记录，数据库是已经运行出来的状态，两者要分别管理。反过来，完整项目的表已经建好，也应保留对应迁移历史，让新环境能重复建立同样的结构。

### 最容易混淆的四条命令

| 命令 | 做什么 | 是否修改数据库 |
| --- | --- | --- |
| `prisma validate` | 检查模型和配置是否合法 | 否 |
| `prisma generate` | 生成应用使用的 Client 代码 | 否，写生成文件 |
| `prisma migrate dev` | 开发时生成并应用结构迁移 | 是；遇到冲突时还可能提示重置，需核对目标库 |
| `prisma migrate deploy` | 在目标环境应用已有的迁移文件 | 是；不根据 schema 生成新迁移 |

另外，项目现有 `test:prepare` 使用 `prisma db push --force-reset`，会重置 SQLite 测试库。它不是这次 PostgreSQL 数据导入的方法，也不应该拿来操作保存迁移数据的库。

`pnpm build` 主要验证代码能否构建；它成功不等于新数据库有表、有数据或连接正常。当前后端的 `prebuild` 也只默认生成 SQLite Client。

## 6. 这次实际做过的迁移步骤

### 第一步：先用一张练习表理解结构变更

我们先在 `todo_prisma_lab` 中创建 `PracticeTodo`，再给已有记录的表增加：

```prisma
priority String @default("normal")
```

**为什么加默认值？** 新字段要求非空，旧记录也必须有一个值。`normal` 就是给旧记录补上的合理初值。

随后在另一个空库 `todo_pg_deploy_lab` 执行 `migrate deploy`，验证同一套迁移文件可以按顺序重建表结构。这练习的是**结构可重复部署**，不会把原练习库中的数据一起复制过去。

### 第二步：检查源数据和用户归属

本机 SQLite 当时有 3 个用户、3 条 Todo。导入前检查是否存在找不到所属用户的 Todo：

```sql
SELECT count(*) AS orphan_todos
FROM "Todo" AS t
LEFT JOIN "User" AS u ON u.id = t.userId
WHERE u.id IS NULL;
```

预期是 `0`。这类记录叫“孤立记录”：例如某条 Todo 的 `userId = 8`，但用户表里没有 ID 为 8 的用户。

全栈开发不能只关心“页面能显示列表”，还需要保证数据之间的关系正确。后端判断 Todo 属于谁，依赖的是 `userId`，不是页面上显示的用户名。

### 第三步：在目标库建立完整表结构

我们为 `todo_app_lab` 创建了完整的 PostgreSQL schema 和 `init_app` 迁移，实际建立：

- `User`：保存用户、邮箱和密码哈希，邮箱有唯一约束。
- `Todo`：保存任务、完成状态、优先级和所属用户。
- 外键 `Todo.userId → User.id`：约束 Todo 必须属于存在的用户。
- `_prisma_migrations`：Prisma 用来记录哪些结构迁移已经执行。

外键配置中的 `onDelete: Cascade` 表示删除一个用户时，会连带删除其 Todo。这是数据库约束的一部分。

通过 `\dt` 确认目标表存在后，又检查业务记录数为 `0 / 0`，再开始一次性导入。这样能避免重复 ID、重复邮箱等冲突。

### 第四步：先导入 User，再导入 Todo

我们用 SQLite 导出 CSV，通过管道直接交给 PostgreSQL 的 `\copy` 导入，没有生成中间 CSV 文件。

```text
SQLite 查询结果 → CSV → 管道 → PostgreSQL \copy → 目标表
```

顺序是 **User → Todo**，因为 Todo 的外键依赖用户已经存在。

导入时保留了原来的 `id` 和 `userId`。例如原先用户 ID 是 2，其 Todo 的 `userId` 也是 2；搬完以后仍然匹配。若重新随意分配用户 ID，就需要额外建立新旧 ID 映射并修改 Todo 的归属。

密码搬的是 `passwordHash`，不是明文密码。后端登录时仍然使用 bcrypt 比较用户输入和原哈希，所以已有账号可以继续登录；不用把哈希再次加密。

字段也需要核对：SQLite 中的日期表示、布尔值必须能被 PostgreSQL 的目标类型正确接收。CSV 只负责传输，不会自动解决所有数据库类型差异。本次导入成功，之后又通过功能验收检查了实际使用结果。

### 第五步：核对数量、关联，再修正自增序列

导入后的核对目标是：

```text
users = 3
todos = 3
orphan_todos = 0
```

但数量一致还不够。这次 PostgreSQL 的 ID 使用 `SERIAL`，背后有一个单独的序列，可以把它理解为“下次发号的计数器”。

导入记录时，我们手动带入了已有 ID。**表里已经有这些 ID，不代表发号计数器也跟着更新。** 因此需要用 `setval` 把序列调整到现有最大 ID，避免下一次新增记录时分配到已有 ID。

```text
表里已有 ID：1、2、3
把序列调整到 3 → 下一次默认分配 4
```

实际操作按每张表的 `MAX(id)` 修正，而不是假设“有 3 条记录，最大 ID 就一定是 3”。记录删除后 ID 可以不连续。

这个调整只改变序列，不修改已有业务记录。本次源表非空；如果以后写通用迁移脚本，还需要单独处理空表情况。

### 第六步：生成独立 PostgreSQL Client，先单独查询

PostgreSQL 演练 Client 输出到：

```text
server/node_modules/.prisma/postgres-app-client
```

原有 SQLite Client 继续保留。我们先绕过 HTTP API，用 PostgreSQL Client 和 `PrismaPg` 查询，拿到了 `{ users: 3, todos: 3 }`。

这样可以先确认“Client → 适配器 → 数据库”这一段是通的。如果这里失败，就先排查连接和生成文件，不必同时怀疑路由、登录或前端。

### 第七步：让 API 根据连接地址选择数据库

现在 [数据库入口](../server/src/lib/prisma.ts) 根据 `DATABASE_URL` 判断：

```text
file:...                       → SQLite Client + SQLite 适配器
postgresql://... 或 postgres://... → PostgreSQL Client + PostgreSQL 适配器
```

所以只改 URL 还不够，代码必须配套选择正确的 Client 和适配器。Prisma CLI 的配置文件负责建表、生成 Client 等命令，不会自动替运行中的 Express 选择连接方式。

当前实现按需加载 PostgreSQL Client，保留了 SQLite 路径。这是演练期间的过渡方案：两份 schema 的业务模型保持一致，代码借用了 SQLite Client 的类型声明。类型声明不能替代运行验证，也不能保证模型分叉后仍兼容。后续若长期维护双数据库，需要再整理模型同步和生成流程。

### 第八步：独立测试库 + 浏览器验收

先创建 `todo_test_lab`，用完整项目迁移建表，并确认首次运行测试前业务记录为 `0 / 0`。

随后对这个库运行已有后端测试：36 个全部通过，覆盖现有的注册、登录、Todo 操作、参数校验、权限和健康检查等场景。

最后启动 API 连接 `todo_app_lab`，启动前端，用已有账号验证：

1. 登录成功，说明导入的用户和密码哈希可用。
2. 原有 Todo 可见，说明数据和用户归属能在应用中正常使用。
3. 新建 Todo 成功，说明插入链路和 ID 分配可用。
4. 修改标题、优先级及完成状态后刷新仍保留，说明数据写入了数据库。
5. 删除验收 Todo 后刷新仍不存在，说明删除实际生效。

自动测试验证可重复的业务规则，手动验收验证迁移数据通过完整页面链路可用，两者共同完成了本地验收。

## 7. 后续复习用的常用命令

以下命令基于**当前本机已有容器、数据库和迁移文件**，不是从零部署脚本。连接串中的密码仅用于本机学习，不能直接用于生产。执行前核对 URL 末尾的数据库名。

### 启动已有数据库容器

在任意目录运行：

```bash
docker start todo-pg-lab
```

影响：启动已有容器，使用原有存储；不主动重建或清空数据库。预期输出容器名。容器停止时 `docker exec` 无法在里面执行查询。

### 生成 PostgreSQL Client

在 `server` 目录运行：

```bash
DATABASE_URL='postgresql://postgres:local-study-only@127.0.0.1:5433/todo_app_lab' \
  pnpm exec prisma generate --config prisma.postgres-app-lab.config.ts
```

影响：写入 Client 生成文件，不修改数据库记录。预期提示生成到独立的 `postgres-app-client` 目录。生成文件位于 `node_modules`，重新安装依赖后应确认它仍存在，必要时重新生成。

### 给测试库应用已有结构迁移

在 `server` 目录运行：

```bash
DATABASE_URL='postgresql://postgres:local-study-only@127.0.0.1:5433/todo_test_lab' \
  pnpm exec prisma migrate deploy --config prisma.postgres-app-lab.config.ts
```

影响：对测试库应用尚未执行的迁移，不复制业务数据。已经应用过时，预期提示没有待执行迁移。日常运行测试不需要反复重建数据库。

### 跑 PostgreSQL 自动测试

在 `server` 目录运行：

```bash
DATABASE_URL='postgresql://postgres:local-study-only@127.0.0.1:5433/todo_test_lab' \
  pnpm exec vitest run
```

影响：删除和创建**测试库**中的业务数据。不要将这里的库名换成 `todo_app_lab`。本次预期结果为 4 个测试文件、36 个测试全部通过。

项目现有 `pnpm test` 在脚本里写死了 `DATABASE_URL=file:./test.db`，会使用 SQLite。即使在外层提供 PostgreSQL URL，也会被脚本覆盖，所以这里直接执行 Vitest。

### 用迁移后的数据库启动 API

在 `server` 目录运行：

```bash
DATABASE_URL='postgresql://postgres:local-study-only@127.0.0.1:5433/todo_app_lab' \
  pnpm dev
```

影响：API 连接练习业务库；启动本身不清空或迁移数据，之后的写接口会修改该库。预期提示监听 3000 端口。已有后端占用端口时，先在对应终端停止它。

这种 `变量=值 命令` 的写法只给本次命令及其子进程传入变量，不会永久修改 `.env` 或其他终端。下次直接运行 `pnpm dev` 时，需要重新确认实际连接地址。

### 启动前端

新开终端，在项目根目录运行：

```bash
pnpm dev:client
```

影响：启动前端开发服务，不直接改数据库。打开终端显示的地址，通常为 `http://localhost:5173`；前端 `/api` 请求代理到 `http://localhost:3000`。

## 8. 这次遇到的现象，应该怎么判断？

| 现象 | 含义与处理 |
| --- | --- |
| `container ... is not running` | 容器存在但停止了，先 `docker start todo-pg-lab`；查询此时尚未执行 |
| 3000 端口的 `/` 返回 404 | 开发模式下后端只提供 API，前端应访问 Vite 地址 |
| `/health` 返回 200 | Express 能响应；它没有查询数据库 |
| `/health/ready` 返回 200，且 `database: ok` | 后端能执行数据库探测查询；还需要业务测试验证表和数据 |
| 测试日志出现 400 或 409 | 可能是预期的错误场景，例如密码错误或邮箱重复；看最终测试是否通过 |
| `pnpm build` 成功 | 代码能构建，不能单独证明 PostgreSQL 迁移完成 |
| 生成 Client 后仍连不上数据库 | 继续检查容器是否运行、端口、数据库名和账号；生成代码不等于建立了连接 |

排查时沿着链路缩小范围：先看数据库服务，再看连接和表，再看 API，最后看页面。每次确认一层，比同时修改多处更容易找到原因。

## 9. 当前阶段结束，下一步学什么？

这次已经掌握了一个小型全栈项目迁移数据库所需的核心实践：管理结构版本、保留数据关系、切换连接、隔离测试数据，并用自动测试和实际功能确认结果。

下一步优先补齐**可重复执行**：

1. 把 PostgreSQL 的 Client 生成、迁移和测试命令整理成项目脚本，减少手输连接串和选错库的机会。
2. 在 CI 中启动独立 PostgreSQL 测试服务，自动建表、生成 Client 并跑测试；本机通过不等于 CI 已覆盖。
3. 如果之后决定生产切换，再整理正式部署配置和数据导入流程。此次 CSV 导入是分步完成的演练，还不是可反复执行、可自动恢复的迁移工具。

现阶段无需为了“学得完整”扩展到高可用集群或复杂运维。能说明每一步修改了哪个库、验证了什么，以及失败时从哪里查起，就是这次学习的关键成果。

相关入口：[部署与学习路线图](deployment-roadmap.md)、[数据库连接代码](../server/src/lib/prisma.ts)、[PostgreSQL 完整模型](../server/prisma/postgres-app-lab.prisma)、[PostgreSQL 迁移配置](../server/prisma.postgres-app-lab.config.ts)。
