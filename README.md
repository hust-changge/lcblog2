# B1gchangBlog

BigChang（刘畅）的技术博客，记录 Java 后端、AI Agent 开发与个人项目实践。

- 作者：刘畅 / BigChang / B1gchang
- GitHub：[hust-changge](https://github.com/hust-changge)
- 项目仓库：[hust-changge/lcblog2](https://github.com/hust-changge/lcblog2)
- 博客域名：[lcaiywh.xyz](https://lcaiywh.xyz/)
- 联系邮箱：18872617747@163.com
- 建站日期：2026年10月12日

本项目基于 [AyeezBlog](https://github.com/Ayeez757/AyeezBlog) 二次开发，保留原项目许可证与贡献历史。

## 项目介绍

前台负责文章阅读与个人展示，管理端负责内容维护，后端提供 REST API。个人兴趣和学习方向包括：

- Java 全栈：Spring、Redis、MySQL、Kafka、OSS、Vue、CSS、MyBatis。
- AI Agent 开发：RAG、MCP、Harness、多智能体。

以上是个人学习标签，不代表项目已经集成全部技术。

## 当前功能

### 博客前台

- **首页**：个人简介、最新 5 篇文章（置顶优先）、技术专栏和精选项目。
- **文章 `/archive`**：按年份归档全部公开文章。
- **专栏 `/topics`**：按分类和标签聚合文章，`?name=` 选择专栏；无分类标签的文章归入“随笔”。
- **项目 `/projects`**：精选项目列表，数据写在 `src/utils/library.js`。
- **文章详情 `/posts/:id`**：Markdown 渲染（DOMPurify 净化）、KaTeX 公式、代码高亮与一键复制、自动文章目录（随滚动高亮，手机端折叠）、专注阅读模式和复制链接。
- **全文搜索**：`⌘K` / `Ctrl+K` 打开，匹配标题、描述、标签和正文。公开列表接口不含正文，搜索时按需拉取，并发上限 3。
- **更多页面**：关于、说说、相册、友链、留言、更新日志，统一由 `src/views/Extra.vue` 渲染。
- **主题**：浅色／深色切换，默认浅色，选择保存在本机 `localStorage`（键名 `bigchang-appearance`）。
- **RSS 与站点地图**：`/rss.xml`、`/sitemap.xml` 由服务器定时任务生成，见下文部署部分；`public/robots.txt` 指向站点地图。
- **访问统计**：生产环境向后端上报 PV/UV，本地开发不上报。
- 保留系统原生鼠标与滚动，无加载遮罩。

### 管理端

- 登录及文章、分类、标签、友链、相册、说说、说说侧栏、追番、更新日志等内容维护，以及访问统计看板。
- 阿里云 OSS 图片上传：文章封面、正文图片（自动插入 Markdown 链接）和说说图片。

### 暂未启用

- **评论**：前台留言、说说详情和文章详情使用 Twikoo，未设置 `VITE_TWIKOO_URL` 时显示“评论暂未开放”并提供邮件联系方式。
- **AI**：DeepSeek 生成文章简介、即梦生成封面，默认关闭。
- 后端 `application.yml` 里有 RabbitMQ 配置，`pom.xml` 也引入了 AMQP 依赖，但目前没有代码使用。

## 技术栈

| 部分 | 当前技术 |
| --- | --- |
| 前台 | Vue 3、Vite 3、Vue Router、Axios、markdown-it、KaTeX、highlight.js、DOMPurify、lucide-vue-next |
| 管理端 | Vue 3、Vite 3、Element Plus |
| 后端 | Spring Boot 3.2.0、MyBatis、PageHelper、JWT、BCrypt、阿里云 OSS SDK、Spring AI |
| 数据库 | MySQL 8.4（生产服务器使用 MariaDB） |
| 线上运行 | Azure VM、Caddy、systemd、Java 21 |
| 备选部署 | Docker Compose、Nginx、GitHub Actions、GHCR |

Maven 编译目标为 Java 17，JDK 17 或 21 均可编译；生产与 Docker 镜像运行 Java 21。容器构建前端使用 Node.js 22。

## 目录结构

```text
B1gchangBlog/
├── B1gchangBlog-Frontend/          # 博客前台
│   └── src/
│       ├── views/                  # Home、Library、PostDetail、Extra
│       ├── components/             # SearchBox、PostList、Projects、Discussion、Status
│       ├── utils/library.js        # 文章加载、专栏聚合、正文索引、项目列表
│       └── api/index.js            # 后端接口封装
├── B1gchangBlog-AdminPanel/        # 内容管理端
├── B1gchangBlog-Backend/           # Maven 多模块后端
│   ├── blog-common/                # JWT、Token 过滤器、全局异常、CORS
│   ├── blog-pojo/                  # 实体与 DTO
│   └── blog-server/                # Controller、Service、Mapper、运行时配置
├── B1gchangBlog建表.sql            # 首次建表及默认欢迎文章
├── B1gchangBlog-migrate-user-password-bcrypt.sql
├── deploy/
│   ├── azure/                      # 当前线上部署：Caddy、systemd、RSS 生成脚本
│   ├── registry/                   # 备选：GHCR 镜像 + Docker Compose
│   ├── prod/                       # 继承自上游的旧 Compose 配置
│   └── OSS.md                      # OSS 配置教程
├── .github/workflows/              # registry-images.yml 构建镜像；其余为上游旧 SSH 工作流
├── tests/                          # Node 静态检查脚本
└── LOCAL-RUN.md                    # 早期 Windows 本机启动记录
```

Java 包名 `cn.ayeez`、数据库名 `ayeezblog` 保留，避免不必要的兼容性修改。

## 后端接口概览

- 前台公开接口：`/post`、`/talk`、`/talk/sidebar`、`/album`、`/links`、`/logs`、`/about`、`/post/stats`。
- 管理接口：`/admin/**`，由 `TokenFilter` 校验请求头 `token` 中的 JWT（含吊销检查），仅放行 `/admin/login`。
- 前台和反向代理统一以 `/api` 前缀访问，代理时去掉前缀。

## 本地运行

准备 Git、Node.js 22、JDK 17 或 21、Maven 3.9、MySQL 8.4，然后克隆：

```bash
git clone https://github.com/hust-changge/lcblog2.git B1gchangBlog
cd B1gchangBlog
```

在独立的 MySQL 实例上导入 `B1gchangBlog建表.sql`。脚本会创建 `ayeezblog` 数据库及默认数据，不能重复当作升级脚本执行。默认管理员为 `admin / admin`，仅供本机体验。

创建 `B1gchangBlog-Backend/blog-server/src/main/resources/application-local-secret.yml`，填写本机连接信息和独立随机 JWT 密钥：

```yaml
hm:
  db:
    host: 127.0.0.1
    port: 13307
    username: your_database_user
    password: your_database_password
  jwt:
    secret-key: replace_with_a_random_secret_of_at_least_32_bytes
server:
  address: 127.0.0.1
  port: 18080
```

端口和账号应与自己的数据库一致。这个文件已被 Git 和 Docker 构建上下文忽略，不要提交真实密码。

编译并启动后端：

```bash
mvn -f B1gchangBlog-Backend/pom.xml package -DskipTests
java -jar B1gchangBlog-Backend/blog-server/target/blog-server-0.0.1-SNAPSHOT.jar
```

再分别打开两个终端启动前台和管理端：

```bash
cd B1gchangBlog-Frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

```bash
cd B1gchangBlog-AdminPanel
npm ci
npm run dev -- --host 127.0.0.1 --port 5175 --strictPort
```

| 服务 | 地址 |
| --- | --- |
| 博客前台 | http://127.0.0.1:5174/ |
| 管理端 | http://127.0.0.1:5175/admin/ |
| 后端 | http://127.0.0.1:18080/ |

前后台开发代理都把 `/api` 转发到 `127.0.0.1:18080`。前台可用 `VITE_API_BASE_URL` 覆盖接口地址。Windows 下使用独立 MySQL 数据目录的启动方式见 [LOCAL-RUN.md](LOCAL-RUN.md)。

## 线上部署：Azure + Caddy

当前 lcaiywh.xyz 运行在 Azure VM 上：

- Caddy 负责 HTTPS，`/api/*` 反向代理到本机 `127.0.0.1:18080`，`www` 跳转到根域名。
- `/media/*` 只转发符合后端生成路径的 OSS 图片。
- 后端 JAR 由 systemd 服务 `bigchang` 管理，数据库为 MariaDB。
- 前台静态文件放在 `/srv/blog/www`，管理端放在 `/srv/blog/www/admin`。
- `bigchang-index.timer` 每 5 分钟运行 `publish-index.py`，从公开文章接口生成 RSS（最近 30 篇）和站点地图。接口失败时保留上一版。

服务器文件位置、更新步骤、OSS 环境变量和 RSS 定时任务的安装命令见 [deploy/azure/README.md](deploy/azure/README.md)。要点：

- 更新代码时不要重跑建表脚本，变更数据库前先用 `mariadb-dump` 备份。
- 发布前台时先上传带哈希的 assets，最后替换 `index.html`，保留 `admin` 目录和两个 XML 软链接。
- 替换 JAR 前备份旧文件并核对 SHA-256，然后运行 `sudo systemctl restart bigchang`。

## 备选部署：GHCR 镜像 + Docker Compose

`deploy/registry/` 提供另一套容器化部署，入口是 `deploy/registry/compose.yml`。`deploy/prod/` 和旧 SSH 工作流是继承自上游的配置，不再使用。

### 1. 等待镜像构建

推送 `main` 后，[Build lcblog2 images](https://github.com/hust-changge/lcblog2/actions) 构建两份 Linux amd64 镜像：

```text
ghcr.io/hust-changge/lcblog2-backend:<完整提交SHA>
ghcr.io/hust-changge/lcblog2-nginx:<完整提交SHA>
```

两个任务必须对应同一完整 SHA 且全部成功。Nginx 镜像包含前台和管理端静态文件，服务器不需要 Node.js、JDK 或 Maven。该镜像只提供 HTTP，不包含 RSS 定时任务。

### 2. 拉取源码并生成配置

服务器需安装 Docker、Docker Compose、Git 和 Python 3：

```bash
git clone https://github.com/hust-changge/lcblog2.git ~/B1gchangBlog
cd ~/B1gchangBlog
```

确认当前提交的两个镜像构建成功后，首次生成私有配置：

```bash
python3 - <<'PY'
from pathlib import Path
import secrets
import subprocess

p = Path('deploy/registry/.env')
if p.exists():
    raise SystemExit('配置已存在，请保留，不要重新生成数据库密码。')
sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
p.touch(mode=0o600)
p.write_text(
    f'IMAGE_TAG={sha}\n'
    f'MYSQL_ROOT_PASSWORD={secrets.token_hex(24)}\n'
    f'MYSQL_PASSWORD={secrets.token_hex(24)}\n'
    f'HM_JWT_SECRET_KEY={secrets.token_hex(32)}\n'
    'HTTP_BIND=127.0.0.1\n', encoding='utf-8')
print('服务器配置已生成。')
PY
```

`.env` 保存数据库密码和镜像版本，已被 Git 忽略。已有数据库时不能更换密码来解决连接问题。

### 3. 登录镜像仓库并启动

私有 GHCR 包需要所属账号的 personal access token **classic**，权限为 `read:packages`。在 Password 提示处输入令牌，不要将令牌写进源码或聊天。

```bash
sudo docker login ghcr.io -u hust-changge
```

定义 Compose 简写（重新登录后需重新定义）：

```bash
dc() {
  sudo docker compose --env-file deploy/registry/.env -f deploy/registry/compose.yml "$@"
}
```

逐条执行，前一步成功后再继续：

```bash
dc config --quiet
dc pull
dc up -d --no-build --pull never
dc ps
```

MySQL 首次自动导入建表脚本及欢迎文章，并禁用默认 `admin / admin` 账号。`mysql`、`backend` 应为 healthy，`nginx` 应为 Up。MySQL 和后端不发布宿主机端口。

```bash
curl --noproxy '*' -fsS 'http://127.0.0.1/api/post/list?page=1&pageSize=12' | python3 -m json.tool --no-ensure-ascii
```

### 4. 设置管理员密码

```bash
sudo apt-get update
sudo apt-get install -y python3-bcrypt
```

生成密码哈希，密码输入不显示：

```bash
umask 077
python3 - <<'PY'
import bcrypt
import getpass
from pathlib import Path

password = getpass.getpass('新管理员密码：')
confirm = getpass.getpass('再次输入：')
if password != confirm:
    raise SystemExit('两次密码不一致。')
if len(password) < 12 or len(password.encode()) > 72:
    raise SystemExit('密码至少12个字符，UTF-8长度不超过72字节。')
hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()
Path('.admin-password.sql').write_text(
    "UPDATE `user` SET password='" + hashed + "', status=1 WHERE username='admin';\n",
    encoding='utf-8')
print('密码哈希已生成。')
PY
```

仅在生成成功后执行，数据库更新成功后再删除临时文件：

```bash
dc exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot ayeezblog' < .admin-password.sql
rm .admin-password.sql
```

### 5. 验收与开放

在自己电脑建立 SSH 隧道，访问 `http://127.0.0.1:18000/` 和 `http://127.0.0.1:18000/admin/` 验收：

```bash
ssh -N -L 18000:127.0.0.1:80 admin@YOUR_SERVER_IP
```

验收成功后，在服务器开放 80 端口：

```bash
sed -i 's/^HTTP_BIND=127.0.0.1$/HTTP_BIND=0.0.0.0/' deploy/registry/.env
dc up -d --no-build --pull never --force-recreate nginx
```

此方式没有 HTTPS，配置证书之前后台登录请使用 SSH 隧道。

### 更新与备份

更新前先备份数据库，并将备份另存到服务器外：

```bash
mkdir -p ~/blog-backups
umask 077
dc exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction --no-tablespaces --set-gtid-purged=OFF ayeezblog' > ~/blog-backups/ayeezblog-$(date +%Y%m%d-%H%M%S).sql
```

更新流程：推送代码 → 两个镜像构建成功 → 服务器拉取源码 → 只更新 `.env` 的 `IMAGE_TAG` → `dc pull` → 重建 backend/nginx → 验收。

```bash
dc up -d --no-build --pull never --force-recreate backend nginx
dc ps
dc logs --tail=80 mysql backend nginx
```

**不要执行 `docker compose down -v`，不要删除 MySQL 数据卷。** 默认数据进入数据库后，修改建表脚本不会更新现有数据，应通过管理端维护。

## 验证命令

在项目根目录执行：

```bash
node tests/cursor.cjs
node tests/personalization.cjs
node tests/theme.cjs
node tests/oss-upload.cjs
node deploy/registry/check.cjs
npm --prefix B1gchangBlog-Frontend run build
npm --prefix B1gchangBlog-AdminPanel run build
mvn -f B1gchangBlog-Backend/pom.xml package -DskipTests
```

| 脚本 | 检查内容 |
| --- | --- |
| `cursor.cjs` | 前台无自定义光标、平滑滚动和加载遮罩 |
| `personalization.cjs` | 首页个人资料、未配置评论时的离线提示 |
| `theme.cjs` | 主题默认值、切换、持久化及存储被禁用时的回退 |
| `oss-upload.cjs` | 管理端正文图片与封面上传互不覆盖 |
| `deploy/registry/check.cjs` | Compose 部署配置（需要 Docker Compose CLI，无需启动引擎） |

Maven 命令只编译打包，跳过后端测试。

## 可选能力

- **Twikoo 评论**：部署自己的评论服务，在前台和管理端构建环境设置 `VITE_TWIKOO_URL`。Docker 构建和 Azure 发布流程目前都没有注入此变量。
- **阿里云 OSS**：后端读取 `OSS_ENDPOINT`、`OSS_REGION`、`OSS_BUCKET`、`OSS_ACCESS_KEY_ID`、`OSS_ACCESS_KEY_SECRET`、`OSS_PUBLIC_URL`。单张上限 10MB，支持 PNG/JPG/GIF/WebP，未配置时仍可发布纯文字文章。完整步骤见 [OSS 配置教程](deploy/OSS.md)。
- **DeepSeek 简介 / 即梦封面**：开关和密钥见后端 `application.yml` 的 `hm.deepseek.*`、`hm.volcengine.*`。生成的封面会转存到 OSS。

`docs/` 中的历史文档保留了上游上下文，部署时以本 README 和 `deploy/azure/README.md` 为准。

## 许可证与致谢

本项目基于 [Apache License 2.0](LICENSE) 开源。感谢 [阿叶 Ayeez / Ayeez757](https://github.com/Ayeez757) 提供原项目，原作者署名、许可证和 Git 贡献历史予以保留。
