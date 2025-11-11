// Mock数据，用于开发模式下绕过数据库初始化问题
export interface Document {
  id: number;
  title: string;
  content: string;
  category: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export const mockDocuments: Document[] = [
  {
    id: 1,
    title: "欢迎使用知记",
    content: "# 知记应用\n这是一个简单的笔记应用，您可以在这里创建、编辑和管理您的笔记。\n\n## 功能特点\n- 创建和编辑富文本文档\n- 支持Markdown格式\n- 代码高亮显示\n- 支持表格、列表等富文本元素\n- 暗黑模式支持",
    category: "系统说明",
    tags: ["介绍", "功能", "使用指南"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 2,
    title: "Markdown使用指南",
    content: "# Markdown指南\n\n## 标题\n\n# 一级标题\n## 二级标题\n### 三级标题\n\n## 格式化\n\n**粗体文本**\n*斜体文本*\n~~删除线~~\n\n## 列表\n\n- 无序列表项1\n- 无序列表项2\n\n1. 有序列表项1\n2. 有序列表项2",
    category: "使用教程",
    tags: ["Markdown", "格式", "教程"],
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date(Date.now() - 86400000).toISOString()
  }
];

// Mock数据库服务
export const mockGetAllDocuments = (): Promise<Document[]> => {
  return Promise.resolve(mockDocuments);
};

export const mockGetDocument = (id: number): Promise<Document | null> => {
  const doc = mockDocuments.find(d => d.id === id);
  return Promise.resolve(doc || null);
};

export const mockCreateDocument = (title: string, content: string, category: string = "未分类", tags: string[] = []): Promise<Document> => {
  const newDoc: Document = {
    id: mockDocuments.length + 1,
    title,
    content,
    category,
    tags,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  mockDocuments.push(newDoc);
  return Promise.resolve(newDoc);
};

export const mockUpdateDocument = (id: number, title: string, content: string, category?: string, tags?: string[]): Promise<void> => {
  const docIndex = mockDocuments.findIndex(d => d.id === id);
  if (docIndex !== -1) {
    mockDocuments[docIndex] = {
      ...mockDocuments[docIndex],
      title,
      content,
      ...(category && { category }),
      ...(tags && { tags }),
      updated_at: new Date().toISOString()
    };
  }
  return Promise.resolve();
};

export const mockDeleteDocument = (id: number): Promise<void> => {
  const docIndex = mockDocuments.findIndex(d => d.id === id);
  if (docIndex !== -1) {
    mockDocuments.splice(docIndex, 1);
  }
  return Promise.resolve();
};