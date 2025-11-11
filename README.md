# 智记 (Zhiji)

智记是一款基于Tauri和React开发的轻量级Markdown文档编辑器，提供文件管理、标签分类、全文搜索等功能，支持本地SQLite数据存储，确保您的文档安全且易于管理。

## 功能特性

- **Markdown编辑**：支持标准Markdown语法的文档创建和编辑
- **文档管理**：通过文件夹组织和管理文档
- **标签系统**：为文档添加标签，方便分类和检索
- **全文搜索**：快速查找文档内容
- **本地存储**：使用SQLite数据库安全存储文档数据
- **跨平台**：基于Tauri框架，支持Windows、macOS和Linux

## 技术栈

### 前端
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Markdown编辑器组件

### 后端
- Rust + Tauri
- SQLite数据库
- Tauri SQL插件

## 安装与运行

### 环境要求

- Node.js (v18+)
- Rust (stable)
- Tauri CLI

### 开发环境设置

1. 克隆项目
   ```bash
   git clone [项目仓库地址]
   cd zhiji
   ```

2. 安装依赖
   ```bash
   npm install
   ```

3. 启动开发服务器
   ```bash
   npm run tauri dev
   ```

### 构建生产版本

```bash
npm run tauri build
```

构建完成后，可在`src-tauri/target/release`目录下找到对应平台的可执行文件。

## 项目结构

```
zhiji/
├── src/              # 前端源代码
│   ├── components/   # React组件
│   ├── services/     # 服务层（存储、API等）
│   ├── utils/        # 工具函数
│   └── types.ts      # TypeScript类型定义
├── src-tauri/        # Tauri后端
│   ├── src/          # Rust源代码
│   │   ├── lib.rs    # 核心功能实现
│   │   └── main.rs   # 应用入口
│   ├── capabilities/ # Tauri权限配置
│   └── tauri.conf.json # Tauri配置文件
└── public/           # 静态资源
```

## 开发指南

### 数据库结构

应用使用SQLite数据库存储以下数据：

- **documents**：文档表，存储文档内容和元数据
- **folders**：文件夹表，用于组织文档
- **tags**：标签表，存储所有可用标签
- **document_tags**：文档-标签关联表

### API调用

前端通过Tauri提供的invoke API与后端通信，主要API包括：

#### 文档操作
- `get_all_documents`：获取所有文档
- `get_document`：获取单个文档
- `create_document`：创建新文档
- `update_document`：更新文档
- `delete_document`：删除文档
- `search_documents`：搜索文档

#### 文件夹操作
- `get_all_folders`：获取所有文件夹
- `create_folder`：创建新文件夹
- `update_folder`：更新文件夹
- `delete_folder`：删除文件夹

#### 标签操作
- `get_all_tags`：获取所有标签
- `create_tag`：创建新标签

## 许可证

[在此添加许可证信息]

## 致谢

- Tauri：https://tauri.app/
- React：https://react.dev/
- SQLite：https://www.sqlite.org/
