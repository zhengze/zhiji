// 测试localStorage功能

export const testLocalStorage = () => {
  try {
    console.log('开始测试localStorage功能...');
    
    // 测试写入
    const testKey = 'test_local_storage_key';
    const testValue = { timestamp: new Date().toISOString(), data: '测试数据' };
    localStorage.setItem(testKey, JSON.stringify(testValue));
    console.log('写入测试成功');
    
    // 测试读取
    const retrievedValue = localStorage.getItem(testKey);
    if (retrievedValue) {
      console.log('读取测试成功:', JSON.parse(retrievedValue));
    } else {
      console.error('读取测试失败: 无法获取值');
    }
    
    // 测试删除
    localStorage.removeItem(testKey);
    const afterDelete = localStorage.getItem(testKey);
    console.log('删除测试成功:', afterDelete === null);
    
    // 测试获取存储大小
    let totalSize = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key);
        if (value) {
          totalSize += new Blob([key + value]).size;
        }
      }
    }
    console.log(`当前localStorage使用量: ${(totalSize / 1024).toFixed(2)} KB`);
    
    return true;
  } catch (error) {
    console.error('localStorage测试失败:', error);
    return false;
  }
};

// 修复保存功能的临时措施
export const manualSaveDocument = (id: number, title: string, content: string, category: string, tags: string[]) => {
  try {
    const docsKey = 'zhiji_documents';
    const docsStr = localStorage.getItem(docsKey);
    const docs = docsStr ? JSON.parse(docsStr) : [];
    
    const docIndex = docs.findIndex((doc: any) => doc.id === id);
    
    if (docIndex === -1) {
      console.error('文档不存在');
      return false;
    }
    
    const updatedDoc = {
      ...docs[docIndex],
      title,
      content,
      category,
      tags,
      updated_at: new Date().toISOString()
    };
    
    docs[docIndex] = updatedDoc;
    localStorage.setItem(docsKey, JSON.stringify(docs));
    
    console.log('手动保存成功');
    return true;
  } catch (error) {
    console.error('手动保存失败:', error);
    return false;
  }
};