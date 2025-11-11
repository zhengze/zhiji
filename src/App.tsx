import { useState, useEffect } from 'react';
import { FaEdit, FaPlus, FaBars, FaTimes, FaMoon, FaSun } from 'react-icons/fa';
import Editor from './components/Editor';
import DocumentList from './components/DocumentList';
// import DocumentForm from './components/DocumentForm';
import { Document, Tag, Folder } from './types';
import { initDatabase, getAllDocuments, getDocument, createDocument, updateDocument, deleteDocument, searchDocuments, getAllFolders, generateFolderTree, createFolder, updateFolder, deleteFolder, getAllTags, createTag } from './services/storage';
import './App.css';

function App() {
  // 状态管理
  const [allDocuments, setAllDocuments] = useState<Document[]>([]); // 始终包含所有文档
  const [documents, setDocuments] = useState<Document[]>([]); // 可能是过滤后的文档
  const [_folders, setFolders] = useState<Folder[]>([]);
  const [folderTree, setFolderTree] = useState<Folder[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [tags, setTags] = useState<Tag[]>([]);
  const [filteredFolder, setFilteredFolder] = useState<number | null>(null);
  const [filteredTag, setFilteredTag] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editorTitle, setEditorTitle] = useState('');
  const [editorContent, setEditorContent] = useState('');

  // 初始化应用
  useEffect(() => {
    const initializeApp = async () => {
      setIsLoading(true);
      try {
        // 初始化数据库
        await initDatabase();
        
        // 加载所有数据
        await loadAllData();
        
        // 如果没有文档，创建一个示例文档
        const allDocs = await getAllDocuments();
        const allFolders = await getAllFolders();
        
        if (allDocs.length === 0) {
          // 如果没有文件夹，创建一个默认文件夹
            if (allFolders.length === 0) {
              await createFolder('我的笔记', null);
              await loadAllData();
            const updatedFolders = await getAllFolders();
            const defaultFolder = updatedFolders.find(f => f.name === '我的笔记');
            
            await createDocument(
              '欢迎使用智记',
              '<p>这是您的第一个笔记！</p><p>您可以：</p><ul><li>编辑笔记标题和内容</li><li>使用工具栏进行格式化</li><li>创建文件夹组织笔记</li><li>添加标签</li><li>搜索笔记</li></ul>',
              defaultFolder ? defaultFolder.id : null,
              ['示例', '欢迎']
            );
          } else {
            // 如果已有文件夹，使用第一个文件夹
            await createDocument(
              '欢迎使用智记',
              '<p>这是您的第一个笔记！</p><p>您可以：</p><ul><li>编辑笔记标题和内容</li><li>使用工具栏进行格式化</li><li>创建文件夹组织笔记</li><li>添加标签</li><li>搜索笔记</li></ul>',
              allFolders[0].id,
              ['示例', '欢迎']
            );
          }
          await loadAllData();
        }
        
      } catch (error) {
        console.error('初始化应用失败:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // 加载所有数据
  const loadAllData = async () => {
    try {
      const docs = await getAllDocuments();
      const allFolders = await getAllFolders();
      const folderTreeData = await generateFolderTree();
      const tagList = await getAllTags();
      
      setAllDocuments(docs); // 始终保存所有文档
      setDocuments(docs); // 初始时显示所有文档
      setFolders(allFolders);
      setFolderTree(folderTreeData);
      setTags(tagList);
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  // 选择文档
  const handleSelectDocument = async (doc: Document) => {
    console.log("doc title:", doc.title)
    setSelectedDocument(doc);
    setEditorTitle(doc.title);
    setEditorContent(doc.content);
    
    // 在移动端选择文档后自动关闭侧边栏
    if (window.innerWidth <= 768) {
      setIsSidebarOpen(false);
    }
  };

  // 创建新文档
  const handleCreateDocument = async (folderId: number | null = null) => {
    // 使用传入的folderId，如果没有则使用当前选中的文件夹，都没有则使用根目录
    const targetFolderId = folderId !== null ? folderId : selectedFolderId;
    const newDoc = await createDocument(
      '新笔记',
      '',
      targetFolderId, // 保存在指定文件夹中
      []
    );
    await loadAllData();
    await handleSelectDocument(newDoc);
  };

  // 处理文件夹选中
  const handleFolderSelect = (folderId: number | null) => {
    setSelectedFolderId(folderId);
  };

  // 保存文档
  const handleSaveDocument = async () => {
    if (!selectedDocument) {
      console.log('保存条件不满足: 没有选中的文档');
      return;
    }
    
    // 获取实际的文档标题，如果editorTitle为空则使用selectedDocument的标题
    const actualTitle = editorTitle.trim() || selectedDocument.title;
    
    if (!actualTitle) {
      console.log('保存条件不满足: 文档标题为空');
      alert('请输入文档标题');
      return;
    }
    
    console.log('开始保存文档...');
    console.log('文档ID:', selectedDocument.id);
    console.log('文档标题:', editorTitle.trim());
    console.log('文档内容长度:', editorContent.length);
    
    // 测试localStorage功能
    try {
      localStorage.setItem('test', 'test');
      localStorage.removeItem('test');
      console.log('localStorage测试结果: 正常工作');
    } catch (error) {
      console.log('localStorage测试结果: 不工作', error);
    }
    
    try {
      console.log('尝试使用标准方法保存...');
      const result = await updateDocument(
        selectedDocument.id,
        actualTitle,
        editorContent,
        selectedDocument.folderId,
        selectedDocument.tags
      );
      
      if (!result) {
        console.error('updateDocument返回null，文档可能不存在');
        
        // 尝试创建新文档（如果原文档不存在）
        console.log('尝试创建新文档...');
        const newDoc = await createDocument(
          actualTitle,
          editorContent,
          selectedDocument.folderId,
          selectedDocument.tags
        );
        setSelectedDocument(newDoc);
        console.log('新文档创建成功');
      } else {
        console.log('标准方法保存成功');
      }
      
      await loadAllData();
      
      // 重新选择已保存的文档以更新状态
      const updatedDoc = await getDocument(selectedDocument.id);
      if (updatedDoc) {
        setSelectedDocument(updatedDoc);
        console.log('文档状态已更新');
      } else {
        console.warn('更新后无法找到文档');
      }
      
      alert('保存成功');
    } catch (error) {
      console.error('标准保存方法失败:', error);
      
      // 尝试使用备用保存方法 - 直接使用createDocument创建新文档
      console.log('尝试使用备用保存方法...');
      try {
        await createDocument(
          editorTitle.trim(),
          editorContent,
          selectedDocument.folderId,
          selectedDocument.tags
        );
        console.log('备用保存方法成功');
        await loadAllData();
        alert('保存成功（使用备用方法创建了新文档）');
      } catch (backupError) {
        console.error('备用保存方法也失败', backupError);
        alert('保存失败，请检查浏览器控制台获取详细错误信息');
      }
    }
  };

  // 删除文档
  const handleDeleteDocument = async (id: number) => {
    try {
      await deleteDocument(id);
      await loadAllData();
      
      // 如果删除的是当前选中的文档，清除选中状态
      if (selectedDocument && selectedDocument.id === id) {
        setSelectedDocument(null);
        setEditorTitle('');
        setEditorContent('');
      }
    } catch (error) {
      console.error('删除文档失败:', error);
      alert('删除失败，请重试');
    }
  };

  // 更新文档标题
  const handleUpdateDocumentTitle = async (id: number, title: string) => {
    try {
      const doc = await getDocument(id);
      if (doc) {
        await updateDocument(id, title, doc.content, doc.folderId, doc.tags);
        await loadAllData();
        
        // 如果更新的是当前选中的文档，更新本地状态
        if (selectedDocument && selectedDocument.id === id) {
          setSelectedDocument(prev => prev ? { ...prev, title } : null);
          setEditorTitle(title);
        }
      }
    } catch (error) {
      console.error('更新文档标题失败:', error);
      alert('更新标题失败，请重试');
    }
  };

  // 更新文件夹名称
  const handleUpdateFolderName = async (id: number, name: string) => {
    try {
      await updateFolder(id, name, null);
      await loadAllData();
    } catch (error) {
      console.error('更新文件夹名称失败:', error);
      alert('更新文件夹名称失败，请重试');
    }
  };

  // 删除文件夹
  const handleDeleteFolder = async (id: number) => {
    try {
      await deleteFolder(id);
      await loadAllData();
    } catch (error) {
      console.error('删除文件夹失败:', error);
      alert('删除文件夹失败，请重试');
    }
  };

  // 搜索文档
  const handleSearchChange = async (query: string) => {
    setSearchQuery(query);
    
    if (query.trim() === '') {
      await loadAllData();
    } else {
      const results = await searchDocuments(query);
      setDocuments(results);
    }
  };

  // 按文件夹筛选
  const handleFilterByFolder = async (folderId: number | null) => {
    if (filteredFolder === folderId) {
      // 如果点击的是当前筛选的文件夹，取消筛选
      setFilteredFolder(null);
      await loadAllData();
    } else {
      setFilteredFolder(folderId);
      setFilteredTag(null); // 重置标签筛选
      
      const allDocs = await getAllDocuments();
      const filtered = allDocs.filter(doc => doc.folderId === folderId);
      setDocuments(filtered);
    }
  };

  // 按标签筛选
  const handleFilterByTag = async (tagName: string) => {
    if (filteredTag === tagName) {
      // 如果点击的是当前筛选的标签，取消筛选
      setFilteredTag(null);
      await loadAllData();
    } else {
      setFilteredTag(tagName);
      setFilteredFolder(null); // 重置文件夹筛选
      
      const allDocs = await getAllDocuments();
      const filtered = allDocs.filter(doc => doc.tags.includes(tagName));
      setDocuments(filtered);
    }
  };

  // 创建文件夹
  const handleCreateFolder = async (parentId: number | null = null) => {
    const folderName = prompt('请输入文件夹名称:');
    if (folderName && folderName.trim()) {
      try {
        await createFolder(folderName.trim(), parentId);
        await loadAllData();
      } catch (error) {
        console.error('创建文件夹失败:', error);
        alert('创建文件夹失败，请重试');
      }
    }
  };

  // 添加标签
  const handleAddTag = async () => {
    const tagName = prompt('请输入标签名称:');
    if (tagName && tagName.trim()) {
      try {
        await createTag(tagName.trim());
        await loadAllData();
      } catch (error) {
        console.error('创建标签失败:', error);
        alert('创建标签失败，请重试');
      }
    }
  };

  // 更新文档元数据 - 这个函数暂时不需要，因为DocumentForm组件未使用
  /* const handleUpdateMetadata = async (folderId: number | null, tags: string[]) => {
    if (!selectedDocument) return;
    
    try {
      await updateDocument(
        selectedDocument.id,
        selectedDocument.title,
        selectedDocument.content,
        folderId,
        tags
      );
      
      // 更新本地状态
      setSelectedDocument(prev => 
        prev ? { ...prev, folderId, tags } : null
      );
      
      await loadAllData();
    } catch (error) {
      console.error('更新文档元数据失败:', error);
    }
  }; */

  // 切换侧边栏
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // 切换暗黑模式
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  // 处理编辑器内容变化
  const handleEditorChange = (title: string, content: string) => {
    console.log('编辑器内容变化:', { titleChanged: title !== editorTitle, contentLengthChanged: content.length !== editorContent.length });
    setEditorTitle(title);
    setEditorContent(content);
  };

  // 渲染加载状态
  if (isLoading) {
    return (
      <div className="app-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  return (
    <div className={`app-container ${isDarkMode ? 'dark' : ''}`}>
      {/* 头部 */}
      <header className="app-header">
        <div className="flex items-center gap-2">
          <button 
            className="menu-toggle"
            onClick={toggleSidebar}
            aria-label={isSidebarOpen ? "关闭侧边栏" : "打开侧边栏"}
          >
            {isSidebarOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
          </button>
          <div className="app-title">
            <FaEdit size={24} />
            <span>智记</span>
          </div>
        </div>
        
        <div className="app-actions">
          <button
            className="btn btn-primary"
            onClick={() => handleCreateDocument()}
            aria-label="新建笔记"
          >
            <FaPlus size={16} />
            <span>新建笔记</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={toggleDarkMode}
            aria-label={isDarkMode ? "切换到亮色模式" : "切换到暗色模式"}
          >
            {isDarkMode ? <FaSun size={16} /> : <FaMoon size={16} />}
          </button>
        </div>
      </header>

      {/* 主内容区域 */}
      <main className="main-content">
        {/* 侧边栏 - 文档列表 */}
        <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
          <DocumentList
            documents={documents} // 可能是过滤后的文档列表
            allDocuments={allDocuments} // 始终包含所有文档
            folderTree={folderTree}
            selectedDocument={selectedDocument}
            onSelectDocument={handleSelectDocument}
            onDeleteDocument={handleDeleteDocument}
            onUpdateDocumentTitle={handleUpdateDocumentTitle}
            onUpdateFolderName={handleUpdateFolderName}
            onDeleteFolder={handleDeleteFolder}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            tags={tags}
            onCreateFolder={handleCreateFolder}
            onCreateDocument={handleCreateDocument}
            onFolderSelect={handleFolderSelect}
            onAddTag={handleAddTag}
            onFilterByFolder={handleFilterByFolder}
            onFilterByTag={handleFilterByTag}
            filteredFolder={filteredFolder}
            filteredTag={filteredTag}
          />
        </aside>

        {/* 侧边栏遮罩层 - 仅在移动端显示 */}
        {/* <div 
          className={`sidebar-overlay ${isSidebarOpen ? 'visible' : ''}`}
          onClick={toggleSidebar}
          aria-hidden="true"
        /> */}

        {/* 编辑器区域 */}
        <div className="editor-container">
          {selectedDocument ? (
            <Editor
              document={selectedDocument}
              onChange={handleEditorChange}
              onSave={handleSaveDocument}
            />
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                <FaEdit />
              </div>
              <h2 className="empty-state-title">选择或创建一个笔记</h2>
              <p className="empty-state-description">
                从左侧列表选择一个笔记进行编辑，或点击上方的"新建笔记"按钮开始创作
              </p>
            </div>
          )}
        </div>


      </main>
    </div>
  );
}

export default App;
