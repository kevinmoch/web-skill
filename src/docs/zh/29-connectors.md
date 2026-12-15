# 连接器：接入外部服务

连接器把外部服务的工具加入助手：查文档、查会议、检索知识库、读取内容服务或调用自建 API。它与[消息通道](#/docs/channels)不同：通道负责消息进出，连接器负责给当前任务提供工具。

## 你能做什么

- 按分类或关键词查找连接器，查看当前配置与启用状态。
- 配置远程 MCP、OAuth2 MCP 或纯 HTTP 服务，测试连接并管理凭据。
- 在输入框旁按当前会话选择要使用的连接器。
- 配置 WeLink 连接器的地址与传输，并保留旧 MCP 配置迁移结果。
- 查看连接器的启停、配置和调用审计，不让凭据进入日志或截图。

## 24 个连接器目录

打开 Console → **连接 → 连接器**。当前目录按底层接入方式分三类：

| 类别 | 连接器 |
| --- | --- |
| 远程直连 MCP（8） | WeLink、腾讯文档、腾讯会议、腾讯乐享、腾讯微云、滴滴、有道云笔记、Dify |
| OAuth2 MCP（5） | 企查查、腾讯设计 Ardot、Notion、OpenAlex、滴答清单 |
| 纯 HTTP OpenAPI（11） | 腾讯 IMA、腾讯新闻、微信读书、QQ 音乐、飞猪、百度地图、携程问道、美团旅游助手、元典、RAGFlow、WeKnora |

![连接器卡片、分类筛选、搜索与启停状态](/docs-assets/connectors/zh/S-connectors-01-grid.png)

每张卡标明接入类型和当前状态。启用开关只有配置满足要求时才应进入可用状态。

![按分类与关键词过滤连接器](/docs-assets/connectors/zh/S-connectors-02-filter-search.png)

分类和搜索只改变当前显示，不改变已保存的启用状态。

## 三种接入方式

### 远程直连 MCP

适合已经有远程 MCP 地址的服务。配置弹窗会按服务要求显示地址、传输和必要凭据。WeLink 也属于这一类，保留可编辑的 MCP 地址与传输方式。

![远程 MCP 连接器的地址、传输与凭据配置](/docs-assets/connectors/zh/S-connectors-03-remote-mcp.png)

保存后可以测试真实连接；失败原因留在当前弹窗或卡片状态中。

### OAuth2 MCP

企查查、腾讯设计 Ardot、Notion、OpenAlex 和滴答清单支持 OAuth2 流程。扩展可以使用 `chrome.identity.launchWebAuthFlow` 完成授权；也提供**手动粘贴 Access Token**的兜底入口。企查查还支持 API Key 双模式。

![OAuth2 连接器的一键授权与手动 Token 兜底](/docs-assets/connectors/zh/S-connectors-04-oauth.png)

授权需要真实浏览器流程；测试环境或手动 Token 只在当前连接器中使用，秘密字段保存后不回显。

### 纯 HTTP OpenAPI

这类连接器直接在浏览器里调用对应 HTTPS JSON/REST 服务，不需要 Python 网关或本机 CLI。配置字段、凭据引导、出站地址限制和超时都按服务真实要求执行。

![纯 HTTP 连接器的服务地址与凭据配置](/docs-assets/connectors/zh/S-connectors-05-http-adapter.png)

不需要安装本地转换服务；不支持的本机 CLI/stdio/IMAP 依赖项不会出现在当前浏览器目录里。

## WeLink 配置与旧 MCP 迁移

WeLink 连接器支持三层配置：扩展构建默认值、Console 当前编辑，以及老用户已有 MCP 配置的一次性迁移。迁移会保留自定义地址、传输、启停、请求头和禁用工具，避免同一服务在 MCP 与连接器里重复出现。

![WeLink 连接器中可编辑的服务地址与传输](/docs-assets/connectors/zh/S-connectors-06-welink-config.png)

地址不是写死常量；修改后先测试，再启用。删除迁移后的连接器不会让旧 MCP 配置复活。

支持附件的 WeLink 工具还可以使用当前会话或较早消息里的附件引用。宿主负责把实际字节转换成服务认识的文件标识，模型无需提供本机路径。

## 按当前会话选择连接器

Console 里至少有一个连接器已启用时，Chatbot 输入区会出现连接器选择器。它可以搜索、逐项开关，并提供**管理连接器**入口。

![输入框旁的连接器选择器与当前会话开关](/docs-assets/connectors/zh/S-connectors-07-picker.png)

这里只列出全局已启用的连接器。每轮实际可用的是“当前会话勾选 ∩ 全局启用”的交集。

- 从未专门设置过的会话跟随当前已启用集合。
- 明确取消全部勾选，相当于这个会话不使用连接器。
- 选择随会话保存；换会话不会把另一会话的勾选带过去。
- 在 Console 禁用某连接器后，即使旧会话仍勾着它，也不会进入当轮工具表。

![两个会话保留各自连接器选择的对照](/docs-assets/connectors/zh/S-connectors-08-session-persistence.png)

会话级选择适合隔离不同任务的数据来源和工具范围。

## 排错与安全

- **连接器不出现**：先在 Console 启用；选择器只在至少一个连接器全局启用时出现。
- **当前会话调不到**：检查会话勾选与全局启用的交集，必要时从选择器跳管理页。
- **测试失败**：检查地址、传输、凭据、OAuth 授权状态、网络与当前出站策略。
- **凭据字段为空**：保存后的秘密字段不回显，不代表没有保存；需要更换时直接输入新值。
- **迁移后服务重复**：检查旧 `welink-mcp-server` 是否已完成一次性迁移；当前行为会去重并记住迁移状态。
- **怀疑凭据进入日志**：立即停止连接器、撤销或更换凭据，并检查审计详情。当前审计只应记录动作、目标和结构化结果。
