
<h1 align="center">DSH Python Manager</h1>

<p align="center"><b>每个工作区一个 conda 环境，每个技能一个 conda 环境——模型永远不用自己挑解释器。</b></p>

<p align="center">🐍 <b>DeepSeek Harness（dsh）的 Python 环境管理插件</b> 🐍</p>

<p align="center">
  <a href="./README.md">English</a> ·
  <a href="#安装">安装</a> ·
  <a href="#绑定如何抵达-python">工作原理</a> ·
  <a href="#配置">配置</a> ·
  <a href="./docs/DETAIL.md">详情</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-blue?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/dependencies-none-brightgreen?style=flat-square" alt="Dependencies" />
  <img src="https://img.shields.io/badge/conda-Miniconda%20%7C%20Anaconda%20%7C%20Miniforge-44A8FE?style=flat-square" alt="Conda" />
  <img src="https://img.shields.io/badge/bundle-%40zlun--yan%2Fdsh--python--manager-lightgrey?style=flat-square" alt="Bundle" />
</p>

DeepSeek Harness 的所有工作区共用 `PATH` 上排第一个的 Python：要 pandas 的技能、钉死 NumPy 1.x 的工作区、还有来回猜该调哪个解释器的模型，全挤在同一个环境里，一条 `pip install` 装错地方是常事。DSH Python Manager 在侧栏加一页 **「Python 环境管理」**：给每个工作区和每个技能绑定自己的 Miniconda 环境，再在同一页面管理 conda 环境和 pip 包。**模型永远不用挑解释器——绑定跟着会话走。**

## 亮点

**🐍 DSH 侧栏里的原生页面：**装好 bundle，点侧栏的 Python 图标，机器上的全部 conda 环境、工作区和技能一览无余。不用记命令、不用手改配置文件、也不会装出第二个 Python 运行时。

- **一个工作区一个环境，一个技能一个环境。** 工作区绑定对该工作区的所有会话生效；技能绑定在模型加载该技能的那一刻接管。优先级：**技能 > 工作区 > DSH 默认**，未绑定的会话保持 DSH 原生 Python 行为不变。
- **模型永远不挑解释器。** 两个宿主侧机制包办一切（[见下文](#绑定如何抵达-python)）：`PATH` 上的 `python` 和 `pip` 解析到绑定的环境，技能向 DSH 索要自带 Python 时拿到的也是绑定环境的解释器。当前技能从会话日志推导——最近一次成功的 `skill` 工具调用——绝不采信模型的自述。
- **装包卸包必须人工确认。** 安装和卸载先弹出写明环境、包、版本和镜像源的对话框，只有携带短时效令牌的第二次请求才会执行 pip。绑定会话里手敲的 `pip install …` 同样会被工具审批门拦下，理由里写明同样的四项事实。
- **不动你的任何文件。** 绑定存放在 `$DSH_HOME/python-env-manager/state.json`。不改技能文件、不改工作区文件、不改 harness 配置的一行字。卸载插件，所有会话立刻回到原样。
- **零依赖、零构建。** 只用 Node 内置模块——没有安装脚本、没有打包器、没有编译步骤，整个插件就是一个包。
- **conda 自动发现。** `CONDA_EXE`、`CONDA_PREFIX`、`PATH` 和常见 Miniconda/Anaconda/Miniforge 安装位置全部检查一遍；实在找不到，插件配置里一行 `condaPath` 指过去就好。
- **镜像源一键可选。** 安装表单的镜像源字段内置预设：PyPI 官方、清华大学、阿里云、中科大、腾讯云、华为云、豆瓣。

## 安装

前提：带 Web 客户端的 DeepSeek Harness（页面挂在侧栏里），以及宿主机上装好的 Miniconda、Anaconda 或 Miniforge。

**方式一，从市场安装。** 上架后，dsh 0.2.1 及以上可在 **插件 → 发现（Discover）** 里一键装好，装了 [dsh-market](https://github.com/dsh-market/dsh-market) 的也能在市场里搜到；npm 包名是 `@zlun-yan/dsh-python-manager`。

**方式二，从插件页安装。** 打开 **插件** → **添加插件**，选择本目录。`@zlun-yan/dsh-python-manager` 出现在已安装列表，侧栏多出一个带 Python 图标的 **「Python 环境管理」** 入口。

**方式三，把安装交给你的 AI。** 把这句话发给它：

> 把 /path/to/dsh-python-manager 作为 DSH bundle 安装，然后打开「Python 环境管理」页面，告诉我列出了哪些环境。

两种方式装完后，页面头部都会显示检测到的 conda 版本。没检测到 conda 时页面会直说，在插件配置里设置 `condaPath` 指向你的安装即可。

## 用法

装好之后正常干活。在页面上给工作区或技能绑定一次环境，之后的每个会话自动解析。页面共三个标签：

- **环境** —— 检测根目录下的全部 conda 环境，含 Python 版本和 pip 包。新建环境（一个名字加可选的 Python 版本）、删除环境（base 受保护）、按可选版本和镜像源装包、卸载任何已装的包。
- **工作区** —— 每个工作区一个环境。绑定对该工作区的所有会话生效。**「当前会话解析」** 框实时列出每个活跃会话的目录、活跃技能，以及该会话的 `python` 此刻指向哪个环境。
- **技能** —— 每个技能一个环境，从 `~/.dsh/skills`、`~/.agents/skills`、`~/.agent`、项目技能根目录和内置技能目录发现。技能绑定优先于工作区绑定。

## 绑定如何抵达 Python

两个宿主侧机制，都不需要模型挑解释器：

1. **`PATH` 上的 Python shim。** 插件把一个 shim 目录挂到 `PATH` 最前面，内含 `python`、`python3`、`pip`、`pip3`。每次工具调用通过 shell 环境注册表拿到可信的 `DSH_PYTHON_*` 值；shim 读取这些值并执行绑定的解释器。没有绑定时，shim 委托给它接管之前排在 `PATH` 第一位的解释器，未绑定会话的行为保持不变。
2. **`load_workspace_dependencies` 结果改写。** 技能向 DSH 请求自带 Python 时，返回结果被替换为绑定环境的解释器、site-packages 目录和已安装的发行版列表。

当前技能从会话日志推导（最近一次成功的 `skill` 工具调用），而非模型指令。工作区解析使用会话的当前工作目录。

## 包变更需要确认

页面的安装和卸载流程先创建一个短时效确认令牌，并弹出写明环境、包、版本和镜像源的对话框；只有携带该令牌的第二次请求才会执行 pip。此外，绑定会话中的 `pip install …` 或 `python -m pip install …` 等命令会被工具审批门拦下，理由中写明同样的四项事实。

管理页面和宿主 API 仅限所有者使用：每个请求都要经过组合的连接信任检查。

## 实测

以下均为真机原样截图。页面语言跟随 DSH 界面语言，此处为中文界面。

新建环境只要一个名字加可选的 Python 版本——留空即最新版。环境建好即自动选中。

![「创建环境」对话框：环境名与 Python 版本，取消与创建按钮](imgs/new-environment.png)

给工作区绑定环境，每行一个下拉框。底部「当前会话解析」逐个还原每个活跃会话——目录、活跃技能，以及它的 `python` 此刻指向哪里。

![「工作区」标签：每个工作区一个环境下拉框，下方是当前会话解析](imgs/workspace-binding.png)

给技能绑定环境同理。每行标明技能来源——`~/.dsh/skills`、`~/.agents/skills`、内置技能——附描述和当前绑定。

![「技能」标签：技能行带来源、描述和各自的环境下拉框](imgs/skill-binding.png)

## 配置

bundle 行接受以下可选字段，在 **插件** 页本 bundle 的卡片里编辑：

```yaml
- id: python-env-manager
  name: '@zlun-yan/dsh-python-manager'
  config:
    condaPath: D:\program\miniconda3\Scripts\conda.exe
    defaultIndexUrl: https://pypi.tuna.tsinghua.edu.cn/simple
    statePath: C:\Users\me\.dsh\python-env-manager\state.json
    shimDir: C:\Users\me\.dsh\python-env-manager\shim
    skillRoots:
      - D:\shared-skills
```

所有字段均可省略。不设 `condaPath` 时，插件会检查 `CONDA_EXE`、`CONDA_PREFIX`、`PATH` 和常见的 Miniconda/Anaconda 安装目录。

## 限制

- conda 管理的是宿主机上的环境；远程或纯容器文件系统不在本版本支持范围内。
- 技能绑定跟随会话中最近一次成功加载的技能。尚未加载技能的会话回退到工作区绑定。
- 命令审批门识别常见 `pip`/`conda` 安装与卸载形式；管理页面才是权威的结构化流程。
- 插件不创建第二个 Python 运行时，只选择已存在的 conda 环境。

## 卸载

在 **插件** 页移除本 bundle，所有会话立刻回到原生 Python。之后删除 `$DSH_HOME/python-env-manager` 目录，可一并清掉状态文件和 shim。

## 文档

| 文档 | 适用场景 |
| :-- | :-- |
| [docs/DETAIL.md](docs/DETAIL.md) | 页面、绑定优先级与确认流程的简版说明 |
| [README.md](README.md) | 同一份说明的英文版 |
| [client.js](client.js) | 管理页面：三个标签、对话框与全部文案 |
| [index.js](index.js) / [lib/core.js](lib/core.js) | 宿主侧：API、shim、绑定与 conda 探测 |

## 免责声明

本项目按现状提供。conda、pip 及你安装的每个包受各自条款与额度约束。插件只选择和管理已存在的环境，本身不附带 Python 运行时，也不为任何特定镜像源背书。
