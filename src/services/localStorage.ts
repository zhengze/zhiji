// 本地存储服务 - 使用IndexedDB实现

import { Document } from './mockData';

// 数据库名称和版本
const DB_NAME = 'ZhiJiDB';
const DB_VERSION = 1;
const STORE_NAME = 'documents';

// 打开数据库连接
const openDB = async (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      // 创建对象存储空间
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
        // 创建索引以支持搜索
        store.createIndex('title', 'title', { unique: false });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('tags', 'tags', { unique: false, multiEntry: true });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
};

// 获取所有文档
export const getAllDocuments = async (): Promise<Document[]> => {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event) => {
      resolve((event.target as IDBRequest<Document[]>).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 获取单个文档
export const getDocument = async (id: number): Promise<Document | null> => {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = (event) => {
      resolve((event.target as IDBRequest<Document | null>).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 创建新文档
export const createDocument = async (title: string, content: string, category: string = "未分类", tags: string[] = []): Promise<Document> => {
  const db = await openDB();
  const newDoc: Omit<Document, 'id'> = {
    title,
    content,
    category,
    tags,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add(newDoc);

    request.onsuccess = (event) => {
      const id = (event.target as IDBRequest<number>).result;
      resolve({ ...newDoc, id });
    };

    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 更新文档
export const updateDocument = async (id: number, title: string, content: string, category?: string, tags?: string[]): Promise<void> => {
  const db = await openDB();
  
  return new Promise(async (resolve, reject) => {
    try {
      // 先获取文档以保留未更新的字段
      const existingDoc = await getDocument(id);
      if (!existingDoc) {
        reject(new Error('文档不存在'));
        return;
      }
      
      const updatedDoc = {
        ...existingDoc,
        title,
        content,
        ...(category !== undefined && { category }),
        ...(tags !== undefined && { tags }),
        updated_at: new Date().toISOString()
      };
      
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(updatedDoc);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = (event) => {
        reject((event.target as IDBRequest).error);
      };
    } catch (error) {
      reject(error);
    }
  });
};

// 删除文档
export const deleteDocument = async (id: number): Promise<void> => {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 搜索文档
export const searchDocuments = async (query: string): Promise<Document[]> => {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    
    request.onsuccess = (event) => {
      const allDocs = (event.target as IDBRequest<Document[]>).result;
      const filteredDocs = allDocs.filter(doc => 
        doc.title.toLowerCase().includes(query.toLowerCase()) ||
        doc.content.toLowerCase().includes(query.toLowerCase()) ||
        doc.category.toLowerCase().includes(query.toLowerCase()) ||
        doc.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
      );
      resolve(filteredDocs);
    };
    
    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 获取所有分类
export const getAllCategories = async (): Promise<string[]> => {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    
    request.onsuccess = (event) => {
      const allDocs = (event.target as IDBRequest<Document[]>).result;
      const categories = [...new Set(allDocs.map(doc => doc.category))];
      resolve(categories);
    };
    
    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 获取所有标签
export const getAllTags = async (): Promise<string[]> => {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    
    request.onsuccess = (event) => {
      const allDocs = (event.target as IDBRequest<Document[]>).result;
      const allTags = allDocs.flatMap(doc => doc.tags);
      const uniqueTags = [...new Set(allTags)];
      resolve(uniqueTags);
    };
    
    request.onerror = (event) => {
      reject((event.target as IDBRequest).error);
    };
  });
};

// 初始化数据库 - 如果本地数据库为空，则从mock数据导入
export const initDatabase = async (mockDocuments: Document[]): Promise<void> => {
  try {
    const existingDocs = await getAllDocuments();
    // 如果数据库为空，则导入mock数据
    if (existingDocs.length === 0) {
      for (const doc of mockDocuments) {
        // 移除id以使用自动生成的id
        const { id, ...docWithoutId } = doc;
        await createDocument(
          docWithoutId.title,
          docWithoutId.content,
          docWithoutId.category,
          docWithoutId.tags
        );
      }
    }
  } catch (error) {
    console.error('初始化数据库失败:', error);
  }
};