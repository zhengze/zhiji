import { Document, Tag, Folder } from '../types';

// 数据库键名
const DB_KEYS = {
  DOCUMENTS: 'zhiji_documents',
  TAGS: 'zhiji_tags',
  FOLDERS: 'zhiji_folders'
};

// 初始化数据库
export const initDatabase = async (): Promise<void> => {
  // 检查并初始化文档存储
  if (!localStorage.getItem(DB_KEYS.DOCUMENTS)) {
    localStorage.setItem(DB_KEYS.DOCUMENTS, JSON.stringify([]));
  }
  
  // 检查并初始化标签存储
  if (!localStorage.getItem(DB_KEYS.TAGS)) {
    localStorage.setItem(DB_KEYS.TAGS, JSON.stringify([]));
  }
  
  // 检查并初始化文件夹存储
  if (!localStorage.getItem(DB_KEYS.FOLDERS)) {
    localStorage.setItem(DB_KEYS.FOLDERS, JSON.stringify([]));
  }
};

// 获取所有文档
export const getAllDocuments = async (): Promise<Document[]> => {
  const docs = localStorage.getItem(DB_KEYS.DOCUMENTS);
  return docs ? JSON.parse(docs) : [];
};

// 获取单个文档
export const getDocument = async (id: number): Promise<Document | null> => {
  const docs = await getAllDocuments();
  return docs.find(doc => doc.id === id) || null;
};

// 获取文件夹下的文档
export const getDocumentsInFolder = async (folderId: number | null): Promise<Document[]> => {
  const docs = await getAllDocuments();
  return docs.filter(doc => doc.folderId === folderId);
};

// 创建文档
export const createDocument = async (
  title: string,
  content: string,
  folderId: number | null,
  tags: string[]
): Promise<Document> => {
  const docs = await getAllDocuments();
  const now = new Date().toISOString();
  
  const newDoc: Document = {
    id: docs.length > 0 ? Math.max(...docs.map(doc => doc.id)) + 1 : 1,
    title,
    content,
    folderId,
    tags,
    created_at: now,
    updated_at: now
  };
  
  // 确保docs数组不包含任何循环引用对象
  const docsToSave = docs.map(doc => ({
    ...doc,
    // 确保不包含任何可能导致循环引用的属性
  }));
  
  docsToSave.push(newDoc);
  localStorage.setItem(DB_KEYS.DOCUMENTS, JSON.stringify(docsToSave));
  
  // 更新标签
  await updateTags(newDoc);
  
  return newDoc;
};

// 更新文档
export const updateDocument = async (
  id: number,
  title: string,
  content: string,
  folderId: number | null,
  tags: string[]
): Promise<Document | null> => {
  const docs = await getAllDocuments();
  const docIndex = docs.findIndex(doc => doc.id === id);
  
  if (docIndex === -1) {
    return null;
  }
  
  const updatedDoc: Document = {
    ...docs[docIndex],
    title,
    content,
    folderId,
    tags,
    updated_at: new Date().toISOString()
  };
  
  // 确保docs数组不包含任何循环引用对象
  const docsToSave = docs.map((doc, index) => {
    if (index === docIndex) {
      return updatedDoc;
    }
    return {
      ...doc,
      // 确保不包含任何可能导致循环引用的属性
    };
  });
  
  localStorage.setItem(DB_KEYS.DOCUMENTS, JSON.stringify(docsToSave));
  
  // 更新标签
  await updateTags(updatedDoc);
  
  return updatedDoc;
};

// 删除文档
export const deleteDocument = async (id: number): Promise<boolean> => {
  const docs = await getAllDocuments();
  const newDocs = docs.filter(doc => doc.id !== id);
  
  if (docs.length === newDocs.length) {
    return false;
  }
  
  localStorage.setItem(DB_KEYS.DOCUMENTS, JSON.stringify(newDocs));
  
  // 清理未使用的标签
  await cleanUnusedTags();
  
  return true;
};

// 搜索文档
export const searchDocuments = async (query: string): Promise<Document[]> => {
  const docs = await getAllDocuments();
  const lowerQuery = query.toLowerCase();
  
  return docs.filter(doc => 
    doc.title.toLowerCase().includes(lowerQuery) ||
    doc.content.toLowerCase().includes(lowerQuery) ||
    doc.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
};

// 获取所有标签
export const getAllTags = async (): Promise<Tag[]> => {
  const tags = localStorage.getItem(DB_KEYS.TAGS);
  return tags ? JSON.parse(tags) : [];
};

// 创建标签
export const createTag = async (name: string): Promise<Tag> => {
  const tags = await getAllTags();
  const trimmedName = name.trim();
  
  // 检查标签是否已存在
  const existingTag = tags.find(tag => tag.name === trimmedName);
  if (existingTag) {
    return existingTag;
  }
  
  const newTag: Tag = {
    id: tags.length > 0 ? Math.max(...tags.map(tag => tag.id)) + 1 : 1,
    name: trimmedName
  };
  
  tags.push(newTag);
  localStorage.setItem(DB_KEYS.TAGS, JSON.stringify(tags));
  
  return newTag;
};

// 删除标签
export const deleteTag = async (id: number): Promise<boolean> => {
  const tags = await getAllTags();
  const newTags = tags.filter(tag => tag.id !== id);
  
  if (tags.length === newTags.length) {
    return false;
  }
  
  const tagToRemove = tags.find(tag => tag.id === id);
  if (!tagToRemove) {
    return false;
  }
  
  localStorage.setItem(DB_KEYS.TAGS, JSON.stringify(newTags));
  
  // 从所有文档中移除该标签
  const docs = await getAllDocuments();
  const updatedDocs = docs.map(doc => ({
    ...doc,
    tags: doc.tags.filter(tag => tag !== tagToRemove.name)
  }));
  
  localStorage.setItem(DB_KEYS.DOCUMENTS, JSON.stringify(updatedDocs));
  
  return true;
};

// 获取所有文件夹
export const getAllFolders = async (): Promise<Folder[]> => {
  const folders = localStorage.getItem(DB_KEYS.FOLDERS);
  return folders ? JSON.parse(folders) : [];
};

// 获取单个文件夹
export const getFolder = async (id: number): Promise<Folder | null> => {
  const folders = await getAllFolders();
  return folders.find(folder => folder.id === id) || null;
};

// 创建文件夹
export const createFolder = async (
  name: string,
  parentId: number | null
): Promise<Folder> => {
  const folders = await getAllFolders();
  const now = new Date().toISOString();
  
  // 检查同名文件夹是否存在
  const hasSameNameFolder = folders.some(folder => 
    folder.name === name && folder.parentId === parentId
  );
  
  if (hasSameNameFolder) {
    throw new Error('同名文件夹已存在');
  }
  
  const newFolder: Folder = {
    id: folders.length > 0 ? Math.max(...folders.map(folder => folder.id)) + 1 : 1,
    name,
    parentId,
    created_at: now,
    updated_at: now
  };
  
  folders.push(newFolder);
  localStorage.setItem(DB_KEYS.FOLDERS, JSON.stringify(folders));
  
  return newFolder;
};

// 更新文件夹
export const updateFolder = async (
  id: number,
  name: string,
  parentId: number | null
): Promise<Folder | null> => {
  const folders = await getAllFolders();
  const folderIndex = folders.findIndex(folder => folder.id === id);
  
  if (folderIndex === -1) {
    return null;
  }
  
  // 检查同名文件夹是否存在
  const hasSameNameFolder = folders.some(folder => 
    folder.id !== id && folder.name === name && folder.parentId === parentId
  );
  
  if (hasSameNameFolder) {
    throw new Error('同名文件夹已存在');
  }
  
  // 检查是否是移动到自己的子文件夹中
  if (parentId !== null) {
    const isParentChild = isDescendant(folders, parentId, id);
    if (isParentChild) {
      throw new Error('不能将文件夹移动到其子文件夹中');
    }
  }
  
  const updatedFolder: Folder = {
    ...folders[folderIndex],
    name,
    parentId,
    updated_at: new Date().toISOString()
  };
  
  folders[folderIndex] = updatedFolder;
  localStorage.setItem(DB_KEYS.FOLDERS, JSON.stringify(folders));
  
  return updatedFolder;
};

// 删除文件夹
export const deleteFolder = async (id: number): Promise<boolean> => {
  const folders = await getAllFolders();
  const folderIndex = folders.findIndex(folder => folder.id === id);
  
  if (folderIndex === -1) {
    return false;
  }
  
  // 获取要删除的文件夹及其所有子文件夹
  const foldersToDelete = getFoldersToDelete(folders, id);
  const folderIdsToDelete = foldersToDelete.map(folder => folder.id);
  
  // 删除文件夹
  const newFolders = folders.filter(folder => 
    !folderIdsToDelete.includes(folder.id)
  );
  
  localStorage.setItem(DB_KEYS.FOLDERS, JSON.stringify(newFolders));
  
  // 将该文件夹下的所有文档移至根目录
  const docs = await getAllDocuments();
  const updatedDocs = docs.map(doc => 
    folderIdsToDelete.includes(doc.folderId as number) 
      ? { ...doc, folderId: null, updated_at: new Date().toISOString() } 
      : doc
  );
  
  localStorage.setItem(DB_KEYS.DOCUMENTS, JSON.stringify(updatedDocs));
  
  return true;
};

// 生成目录树
export const generateFolderTree = async (): Promise<any[]> => {
  const folders = await getAllFolders();
  const documents = await getAllDocuments();
  
  // 按parentId分组文件夹
  const foldersByParentId = new Map<number | null, Folder[]>();
  folders.forEach(folder => {
    const parentId = folder.parentId;
    if (!foldersByParentId.has(parentId)) {
      foldersByParentId.set(parentId, []);
    }
    foldersByParentId.get(parentId)!.push(folder);
  });
  
  // 按folderId分组文档
  const documentsByFolderId = new Map<number | null, Document[]>();
  documents.forEach(doc => {
    const folderId = doc.folderId;
    if (!documentsByFolderId.has(folderId)) {
      documentsByFolderId.set(folderId, []);
    }
    documentsByFolderId.get(folderId)!.push(doc);
  });
  
  // 递归构建目录树
  const buildTree = (parentId: number | null): any[] => {
    const result: any[] = [];
    
    // 添加文件夹
    const childFolders = foldersByParentId.get(parentId) || [];
    childFolders.sort((a, b) => a.name.localeCompare(b.name)).forEach(folder => {
      result.push({
        type: 'folder',
        data: folder,
        children: buildTree(folder.id)
      });
    });
    
    // 添加文档
    const childDocuments = documentsByFolderId.get(parentId) || [];
    childDocuments.sort((a, b) => a.title.localeCompare(b.title)).forEach(doc => {
      result.push({
        type: 'document',
        data: doc
      });
    });
    
    return result;
  };
  
  return buildTree(null);
};

// 辅助函数: 更新标签
const updateTags = async (doc: Document): Promise<void> => {
  for (const tagName of doc.tags) {
    await createTag(tagName);
  }
};

// 辅助函数: 清理未使用的标签
const cleanUnusedTags = async (): Promise<void> => {
  const docs = await getAllDocuments();
  const tags = await getAllTags();
  
  const usedTagNames = new Set<string>();
  docs.forEach(doc => doc.tags.forEach(tag => usedTagNames.add(tag)));
  
  const newTags = tags.filter(tag => usedTagNames.has(tag.name));
  
  if (tags.length !== newTags.length) {
    localStorage.setItem(DB_KEYS.TAGS, JSON.stringify(newTags));
  }
};

// 辅助函数: 检查文件夹是否是另一个文件夹的后代
const isDescendant = (folders: Folder[], parentId: number, childId: number): boolean => {
  const queue = [parentId];
  
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    
    if (currentId === childId) {
      return true;
    }
    
    const childFolders = folders.filter(folder => folder.parentId === currentId);
    childFolders.forEach(folder => queue.push(folder.id));
  }
  
  return false;
};

// 辅助函数: 获取要删除的所有文件夹
const getFoldersToDelete = (folders: Folder[], folderId: number): Folder[] => {
  const result: Folder[] = [];
  
  // 先查找目标文件夹
  const targetFolder = folders.find(folder => folder.id === folderId);
  if (!targetFolder) {
    return result;
  }
  
  result.push(targetFolder);
  
  // 递归查找所有子文件夹
  const findChildFolders = (id: number) => {
    const childFolders = folders.filter(folder => folder.parentId === id);
    childFolders.forEach(folder => {
      result.push(folder);
      findChildFolders(folder.id);
    });
  };
  
  findChildFolders(folderId);
  
  return result;
};