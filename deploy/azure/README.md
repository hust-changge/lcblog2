# lcaiywh.xyz 部署记录

印度 Azure VM 上使用 Caddy、Java 21 和 MariaDB。公网只需要 HTTP 和 HTTPS，应用监听 127.0.0.1:18080。www 跳转至根域名。域名由阿里云解析，切换前两条 A 记录均为 47.100.200.143，TTL 为 10 分钟。

| 内容 | 服务器位置 |
| --- | --- |
| 博客和后台静态文件 | /srv/blog/www 和 /srv/blog/www/admin |
| 后端 | /opt/blog/blog.jar |
| 服务配置 | /etc/systemd/system/bigchang.service |
| 数据库和 JWT 等环境变量 | /etc/bigchang.env（仅 root 可读） |
| OSS 环境变量 | /etc/bigchang-oss.env（root:root，权限 600） |
| OSS 服务配置 | /etc/systemd/system/bigchang.service.d/oss.conf |
| 运行时配置 | /var/lib/bigchang/runtime-config.yml |
| 反向代理和 HTTPS | /etc/caddy/Caddyfile |

## 更新与检查

分别在前台和管理端目录运行 `npm ci` 和 `npm run build`。上传各自的 dist 目录内容，先更新 assets 再替换 index.html。前台目录包含管理端子目录，避免清空整个目录。

在后端目录用 JDK 21 运行 `sh mvnw package`。备份旧 JAR，核对上传文件的 SHA-256 后再替换并运行 `sudo systemctl restart bigchang`。数据库 ayeezblog 已初始化，更新代码时不要重跑建表脚本。变更数据库前用 mariadb-dump 备份。

```sh
sudo systemctl status bigchang caddy mariadb
sudo journalctl -u bigchang -n 50
curl -fsS https://lcaiywh.xyz/api/post/list
curl -I https://www.lcaiywh.xyz/
```

管理入口为 https://lcaiywh.xyz/admin/ 。本目录不包含密码。Twikoo 评论和 AI 生成功能需要单独配置。

## OSS 图片上传

管理端通过 `POST /api/admin/upload/oss` 提交图片。后端使用专用 RAM 用户 `bigchang-blog-upload`，绑定策略 `B1gchangBlogImagesPutOnly`。权限限于桶内 `images/`、`covers/` 和 `talks/` 的 `oss:PutObject`，不含删除或列举权限。该桶原有权限为公共读，请勿上传私密文件。

服务器的 OSS 环境变量如下。另需在同一受限文件中配置 `OSS_ACCESS_KEY_ID` 和 `OSS_ACCESS_KEY_SECRET`，不要提交到 Git。

```dotenv
OSS_ENDPOINT=https://oss-cn-shanghai.aliyuncs.com
OSS_REGION=cn-shanghai
OSS_BUCKET=b1gchangblog-images
OSS_PUBLIC_URL=https://lcaiywh.xyz/media
```

Caddy 只转发符合后端生成路径的 GET 和 HEAD 请求，例如 `/media/images/YYYY/MM/DD/<uuid>.png`。它会去除 OSS 的强制下载响应头。图片经过印度服务器，访问会消耗 OSS 外网流量和 Azure 出站流量。若后端改变目录或文件名格式，需同步调整 Caddyfile。

首次部署时将本目录的 `bigchang.service.d/oss.conf` 同步到同名 systemd 配置目录，运行 `sudo systemctl daemon-reload`。轮换密钥后运行 `sudo systemctl restart bigchang`，验证正文、封面和说说均可上传且返回链接能打开，再停用旧密钥。

## 前台订阅和站点地图

首页、文章和搜索直接使用原来的公开 API。定时任务每五分钟从同一接口分页读取公开文章，按发布时间生成最近 30 篇文章的 RSS 摘要和全站文章地图。接口失败时保留上一版，不读取后台凭据。只发布前台时保留 www 下的两个 XML 软链接和 admin 目录。

首次部署时在服务器上从本目录运行以下命令。更新脚本后可手动运行服务刷新。

~~~sh
sudo install -m644 publish-index.py /opt/blog/
sudo install -m644 bigchang-index.service bigchang-index.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl start bigchang-index.service
sudo ln -s /var/lib/bigchang-index/rss.xml /srv/blog/www/rss.xml
sudo ln -s /var/lib/bigchang-index/sitemap.xml /srv/blog/www/sitemap.xml
sudo systemctl enable --now bigchang-index.timer
curl -fsS https://lcaiywh.xyz/rss.xml
curl -fsS https://lcaiywh.xyz/sitemap.xml
~~~

发布前备份前台文件到 /var/backups，排除 admin。先复制带哈希的 assets，最后原子替换 index.html。回退时从备份恢复前台静态文件，保留 admin 和后端服务。
