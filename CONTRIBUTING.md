# 贡献指南

感谢您对智记(Zhiji)项目的兴趣！我们欢迎各种形式的贡献，无论是代码提交、bug报告、功能请求还是文档改进。

## 行为准则

参与本项目的所有贡献者都应保持友好、尊重的态度，共同营造一个包容的社区环境。

## 如何贡献

### 报告问题

如果您发现了bug或有新功能建议，请在项目的Issues页面提交一个新的issue，并尽可能提供详细信息：

- 清晰的问题描述
- 复现步骤
- 期望行为与实际行为的对比
- 相关截图或错误日志（如适用）

### 代码贡献

1. **Fork项目仓库**

2. **克隆您的Fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/zhiji.git
   cd zhiji
   ```

3. **创建功能分支**
   ```bash
   git checkout -b feature/your-feature-name
   ```

4. **安装依赖并进行开发**
   ```bash
   npm install
   npm run tauri dev
   ```

5. **编写代码并确保通过测试**

6. **提交更改**
   ```bash
   git add .
   git commit -m "Add descriptive commit message"
   ```

7. **推送至GitHub**
   ```bash
   git push origin feature/your-feature-name
   ```

8. **创建Pull Request**
   - 返回到您的GitHub Fork页面
   - 点击"Compare & pull request"
   - 提供清晰的PR描述，说明您的更改内容和目的

## 开发规范

### 代码风格

- 前端代码遵循ESLint和Prettier的规范
- Rust代码遵循Rustfmt的标准格式
- 保持代码整洁，添加适当的注释

### 提交信息

请使用清晰、描述性的提交信息，格式建议如下：

```
类型: 简短描述

详细说明（可选）
```

常见类型：
- `feat`: 新功能
- `fix`: 修复bug
- `docs`: 文档更新
- `style`: 代码风格改进（不影响功能）
- `refactor`: 代码重构
- `perf`: 性能优化
- `test`: 测试相关

## 代码审查

提交PR后，项目维护者会进行代码审查。请耐心等待并及时回应审查意见。

## 联系方式

如有任何问题或建议，可以通过以下方式联系项目维护者：

- GitHub Issues
- [其他联系方式，如适用]

再次感谢您的贡献！