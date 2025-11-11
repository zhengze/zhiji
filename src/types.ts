// 标签类型
export interface Tag {
  id: number;
  name: string;
}

// 文件夹类型
export interface Folder {
  id: number;
  name: string;
  parentId: number | null;
  created_at: string;
  updated_at: string;
  subfolders?: Folder[];
}

// 文档类型
export interface Document {
  id: number;
  title: string;
  content: string;
  folderId: number | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}