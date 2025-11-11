import React, { useState, useRef, useEffect } from 'react';
import type { Document, Tag, Folder } from '../types';
import { highlightText, getTextSummaryFromHtml } from '../utils/searchUtils.tsx';
import { FaEdit, FaTrash, FaFolder, FaFolderOpen, FaFile, FaTag, FaPlus, FaChevronDown, FaChevronRight, FaEdit as FaRename } from 'react-icons/fa';

// 定义实际的FolderItem结构
interface FolderItem {
  type: 'folder' | 'document';
  data: {
    id: number;
    name?: string;
    parentId?: number | null;
    created_at: string;
    updated_at: string;
    title?: string;
    content?: string;
    folderId?: number | null;
    tags?: string[];
  };
  children?: FolderItem[];
}

// 将实际的folder数据结构转换为代码期望的Folder结构
const convertToFolderStructure = (folderItems: FolderItem[]): Folder[] => {
  return folderItems
    .filter(item => item.type === 'folder')
    .map(item => ({
      id: item.data.id,
      name: item.data.name || '未命名文件夹',
      parentId: item.data.parentId || null,
      created_at: item.data.created_at,
      updated_at: item.data.updated_at,
      subfolders: item.children ? convertToFolderStructure(item.children) : []
    }));
};

// 递归查找文件夹
const findFolderInTree = (folders: Folder[], folderId: number | null | undefined): Folder | undefined => {
  if (!folderId) return undefined;
  
  for (const folder of folders) {
    if (folder.id === folderId) {
      return folder;
    }
    if (folder.subfolders && folder.subfolders.length > 0) {
      const found = findFolderInTree(folder.subfolders, folderId);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
};

interface DocumentListProps {
  documents: Document[]; // 可能是过滤后的文档列表
  allDocuments: Document[]; // 始终包含所有文档，用于计算文件夹中的文件数量
  folderTree: Folder[];
  selectedDocument: Document | null;
  onSelectDocument: (document: Document) => void;
  onDeleteDocument: (id: number) => void;
  onUpdateDocumentTitle: (id: number, title: string) => void;
  onUpdateFolderName: (id: number, name: string) => void;
  onDeleteFolder: (id: number) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  tags: Tag[];
  onCreateFolder: (parentId?: number | null) => void;
  onCreateDocument: (folderId: number | null) => void;
  onFolderSelect: (folderId: number | null) => void;
  onAddTag: () => void;
  onFilterByFolder: (folderId: number | null) => void;
  onFilterByTag: (tagName: string) => void;
  filteredFolder: number | null;
  filteredTag: string | null;
}

const DocumentList: React.FC<DocumentListProps> = ({
  documents,
  allDocuments, // 来自App组件的完整文档列表
  folderTree,
  selectedDocument,
  onSelectDocument,
  onDeleteDocument,
  onUpdateDocumentTitle,
  onUpdateFolderName,
  onDeleteFolder,
  searchQuery,
  onSearchChange,
  tags,
  onCreateFolder,
  onCreateDocument,
  onFolderSelect,
  onAddTag,
  onFilterByFolder,
  onFilterByTag,
  filteredFolder,
  filteredTag
}) => {
  // 展开的文件夹状态
  const [expandedFolders, setExpandedFolders] = useState<number[]>([]);
  // 右键菜单状态
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    show: boolean;
    itemType: 'folder' | 'document' | null;
    itemId: number | null;
  }>({ x: 0, y: 0, show: false, itemType: null, itemId: null });
  // 重命名状态
  const [renamingFolder, setRenamingFolder] = useState<number | null>(null);
  const [renamingDocument, setRenamingDocument] = useState<number | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);
  // 新建菜单状态
  const [showCreateMenu, setShowCreateMenu] = useState<number | string | null>(null);

  // 格式化日期
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 获取文档内容的纯文本摘要
  const getDocumentSummary = (html: string) => {
    return getTextSummaryFromHtml(html);
  };

  // 处理删除确认
  const handleDelete = (id: number, title: string) => {
    if (window.confirm(`确定要删除笔记 "${title}" 吗？`)) {
      onDeleteDocument(id);
    }
  };

  // 处理文件夹删除
  const handleFolderDelete = (id: number, name: string) => {
    if (window.confirm(`确定要删除文件夹 "${name}" 吗？文件夹内的所有笔记将移至根目录。`)) {
      onDeleteFolder(id);
    }
  };

  // 处理右键菜单
  const handleContextMenu = (e: React.MouseEvent, type: 'folder' | 'document', id: number) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      show: true,
      itemType: type,
      itemId: id
    });
  };

  // 关闭右键菜单
  const closeContextMenu = () => {
    setContextMenu(prev => ({ ...prev, show: false }));
  };

  // 处理重命名
  const handleRename = (type: 'folder' | 'document', id: number, currentName: string) => {
    closeContextMenu();
    setRenameInput(currentName);
    
    if (type === 'folder') {
      setRenamingFolder(id);
      setRenamingDocument(null);
    } else {
      setRenamingDocument(id);
      setRenamingFolder(null);
    }
    
    // 延迟聚焦输入框，确保DOM已经更新
    setTimeout(() => {
      if (renameInputRef.current) {
        renameInputRef.current.focus();
        renameInputRef.current.select();
      }
    }, 0);
  };

  // 处理重命名确认
  const handleRenameConfirm = () => {
    const trimmedName = renameInput.trim();
    if (!trimmedName) return;
    
    if (renamingFolder !== null) {
      onUpdateFolderName(renamingFolder, trimmedName);
      setRenamingFolder(null);
    } else if (renamingDocument !== null) {
      onUpdateDocumentTitle(renamingDocument, trimmedName);
      setRenamingDocument(null);
    }
  };

  // 处理重命名取消
  const handleRenameCancel = () => {
    setRenamingFolder(null);
    setRenamingDocument(null);
  };

  // 切换文件夹展开/折叠状态
  const toggleFolder = (folderId: number) => {
    setExpandedFolders(prev => 
      prev.includes(folderId) 
        ? prev.filter(id => id !== folderId) 
        : [...prev, folderId]
    );
  };

  // 监听点击事件，关闭右键菜单
  useEffect(() => {
    const handleClick = () => {
      closeContextMenu();
    };

    document.addEventListener('click', handleClick);
    
    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, []);

  // 监听ESC键，取消重命名和点击其他地方关闭下拉菜单
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleRenameCancel();
        setShowCreateMenu(null);
      }
      if (e.key === 'Enter') {
        handleRenameConfirm();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // 如果点击的不是下拉菜单或其内部元素，并且下拉菜单是打开的，则关闭它
      if (!target.closest('.action-dropdown') && showCreateMenu !== null) {
        setShowCreateMenu(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClickOutside);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showCreateMenu]);

  // 处理文件夹点击
  const handleFolderClick = (folderId: number | null) => {
    onFilterByFolder(folderId);
    onFolderSelect(folderId);
  };

  // 递归渲染文件夹树
  const renderFolderTree = (folders: Folder[], level = 0) => {
    return folders.map((folder: Folder) => {
      const isExpanded = expandedFolders.includes(folder.id);
      const hasSubfolders = folder.subfolders && folder.subfolders.length > 0;
      // 使用allDocuments计算文件夹中的文件数量，确保不过滤
      const folderDocuments = allDocuments.filter(doc => doc.folderId === folder.id);
      const isRenaming = renamingFolder === folder.id;
      return (
        <div key={folder.id} className="folder-tree-item">
          <div 
            className={`folder-item flex items-center py-1 px-2 cursor-pointer hover:bg-gray-50 rounded ${filteredFolder === folder.id ? 'bg-blue-50' : ''}`}
            style={{ paddingLeft: `${level * 16 + 8}px` }}
            onContextMenu={(e) => handleContextMenu(e, 'folder', folder.id)}
          >
            <div 
              className="folder-toggle mr-2 text-gray-500 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                toggleFolder(folder.id);
              }}
            >
              {(hasSubfolders || folderDocuments.length > 0) ? (
                isExpanded ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />
              ) : (
                <span className="w-4" />
              )}
            </div>
            <div 
              className="folder-icon mr-2 text-yellow-600"
              onClick={(e) => {
                e.stopPropagation();
                handleFolderClick(folder.id);
              }}
            >
              {isExpanded ? <FaFolderOpen size={16} /> : <FaFolder size={16} />}
            </div>
            <div className="folder-name flex-1 truncate">
              {isRenaming ? (
                <input
                  ref={renameInputRef}
                  type="text"
                  value={renameInput}
                  onChange={(e) => setRenameInput(e.target.value)}
                  onBlur={handleRenameConfirm}
                  className="rename-input w-full"
                />
              ) : (
                <div className="flex items-center" onClick={() => handleFolderClick(folder.id)}>
                  <span className="text-gray-800 font-medium inline-block min-w-[50px] truncate">{folder.name}</span>
                  <span className="ml-1 text-xs text-gray-400">
                    ({folderDocuments.length})
                  </span>
                </div>
              )}
            </div>
            <div 
              className="folder-actions"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="action-dropdown">
                <button 
                  className="text-gray-400 hover:text-green-500 p-1 rounded"
                  title="新建"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowCreateMenu(prev => (prev === folder.id ? null : folder.id));
                  }}
                >
                  <FaPlus size={12} />
                </button>
                {showCreateMenu === folder.id && (
                  <div className="absolute z-10 mt-1 w-[180px] bg-white border border-gray-300 rounded-md shadow-lg py-1">
                    <button
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors"
                      onClick={() => {
                        onCreateFolder(folder.id);
                        setShowCreateMenu(null);
                      }}
                    >
                      新建子文件夹
                    </button>
                    <button
                      className="dropdown-item px-4 py-2 hover:bg-gray-100 w-full text-left text-sm"
                      onClick={() => {
                        onCreateDocument(folder.id);
                        setShowCreateMenu(null);
                      }}
                    >
                      新建文件
                    </button>
                  </div>
                )}
              </div>
              <button 
                className="text-gray-400 hover:text-red-500 p-1 rounded ml-1"
                title="删除文件夹"
                onClick={() => handleFolderDelete(folder.id, folder.name)}
              >
                <FaTrash size={12} />
              </button>
            </div>
          </div>
          
          {isExpanded && hasSubfolders && folder.subfolders && (
            <div className="subfolders fade-in">
              {renderFolderTree(folder.subfolders, level + 1)}
            </div>
          )}
          
          {/* 显示当前文件夹下的文档 */}
          {isExpanded && folderDocuments.length > 0 && (
            <div className="folder-documents">
              {folderDocuments
                .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())
                .map(doc => {
                const isRenamingDoc = renamingDocument === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`document-item ${selectedDocument?.id === doc.id ? 'selected' : ''}`}
                    onClick={() => onSelectDocument(doc)}
                    onContextMenu={(e) => handleContextMenu(e, 'document', doc.id)}
                    style={{ paddingLeft: `${level * 16 + 36}px` }}
                    title={doc.title || '无标题笔记'}
                  >
                    <div className="document-item-header">
                      <div className="document-item-icon mr-2 text-blue-500">
                        <FaFile size={14} />
                      </div>
                      <h3 className="document-item-title">
                        {isRenamingDoc ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            value={renameInput}
                            onChange={(e) => setRenameInput(e.target.value)}
                            onBlur={handleRenameConfirm}
                            className="rename-input w-full"
                          />
                        ) : (
                          searchQuery ? 
                            highlightText(doc.title || '无标题笔记', searchQuery)
                          : 
                            (doc.title || '无标题笔记')
                        )}
                      </h3>
                      <div className="document-item-actions">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(doc.id, doc.title || '无标题笔记');
                          }}
                          className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded"
                          title="删除"
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    </div>
                    <p className="document-item-summary">
                      {searchQuery ? 
                        highlightText(getDocumentSummary(doc.content), searchQuery)
                      : 
                        getDocumentSummary(doc.content)
                      }
                    </p>
                    <div className="document-item-meta">
                      <div className="document-item-tags">
                        {doc.tags.slice(0, 2).map((tag, index) => (
                          <span key={index} className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full">
                            {tag}
                          </span>
                        ))}
                        {doc.tags.length > 2 && (
                          <span className="text-xs text-gray-400">+{doc.tags.length - 2}</span>
                        )}
                      </div>
                      <span className="document-item-date">
                        {formatDate(doc.updated_at || doc.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-white border-r sidebar-content relative">
      {/* 搜索栏 */}
      <div className="p-3 border-b">
        <div className="relative">
          <input
            type="text"
            placeholder="搜索笔记..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {/* 标签区域 */}
      <div className="p-3 border-b max-h-40 overflow-y-auto">
        <div className="tags-section">
          <div className="section-header">
            <h3 className="section-title">
              <FaTag size={16} />
              标签
            </h3>
            <button 
              onClick={onAddTag} 
              className="add-button"
              title="添加标签"
            >
              <FaPlus size={14} />
            </button>
          </div>
          <div className="tags-container">
            {tags.map((tag) => (
              <button
                key={`tag-${tag.id}`}
                onClick={() => onFilterByTag(tag.name)}
                className={`content-tag ${filteredTag === tag.name ? 'active' : ''}`}
                title={`筛选: ${tag.name}`}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 目录树和文档列表 */}
      <div className="flex-1 overflow-y-auto">
        {/* 根目录按钮 */}
        <div 
          className={`folder-item flex items-center py-1 px-2 cursor-pointer hover:bg-gray-50 rounded ${filteredFolder === null ? 'bg-blue-50' : ''}`}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div 
            className="folder-icon mr-2 text-yellow-600"
            onClick={() => handleFolderClick(null)}
          >
            <FaFolderOpen size={16} />
          </div>
          <div 
            className="folder-name flex-1" 
            onClick={() => handleFolderClick(null)}
          >
            所有笔记
            <span className="ml-1 text-xs text-gray-400">
              ({allDocuments.length})
            </span>
          </div>
          <div className="folder-actions">
            <div className="action-dropdown">
              <button 
                className="text-gray-400 hover:text-green-500 p-1 rounded"
                title="新建"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCreateMenu(prev => (prev === 'root' ? null : 'root'));
                }}
              >
                <FaPlus size={12} />
              </button>
              {showCreateMenu === 'root' && (
                <div className="absolute z-10 mt-1 w-[180px] bg-white border border-gray-300 rounded-md shadow-lg py-1">
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors"
                    onClick={() => {
                      onCreateFolder(null);
                      setShowCreateMenu(null);
                    }}
                  >
                    新建文件夹
                  </button>
                  <button
                    className="dropdown-item px-4 py-2 hover:bg-gray-100 w-full text-left text-sm"
                    onClick={() => {
                      onCreateDocument(null);
                      setShowCreateMenu(null);
                    }}
                  >
                    新建文件
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* 显示根目录下的文档 */}
        {filteredFolder === null && (
          <div className="folder-documents fade-in">
            {documents
              .filter(doc => doc.folderId === null)
              .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())
              .map(doc => {
                const isRenamingDoc = renamingDocument === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`document-item ${selectedDocument?.id === doc.id ? 'selected' : ''}`}
                    onClick={() => onSelectDocument(doc)}
                    onContextMenu={(e) => handleContextMenu(e, 'document', doc.id)}
                    style={{ paddingLeft: '36px' }}
                    title={doc.title || '无标题笔记'}
                  >
                    <div className="document-item-header">
                      <div className="document-item-icon mr-2 text-blue-500">
                        <FaFile size={14} />
                      </div>
                      <h3 className="document-item-title">
                        {isRenamingDoc ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            value={renameInput}
                            onChange={(e) => setRenameInput(e.target.value)}
                            onBlur={handleRenameConfirm}
                            className="rename-input w-full"
                          />
                        ) : (
                          doc.title || '无标题笔记'
                        )}
                      </h3>
                      <div className="document-item-actions">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(doc.id, doc.title || '无标题笔记');
                          }}
                          className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded"
                          title="删除"
                        >
                          <FaTrash size={14} />
                        </button>
                      </div>
                    </div>
                    <p className="document-item-summary">
                      {getDocumentSummary(doc.content)}
                    </p>
                    <div className="document-item-meta">
                      <div className="document-item-tags">
                        {doc.tags.slice(0, 2).map((tag, index) => (
                          <span key={index} className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full">
                            {tag}
                          </span>
                        ))}
                        {doc.tags.length > 2 && (
                          <span className="text-xs text-gray-400">+{doc.tags.length - 2}</span>
                        )}
                      </div>
                      <span className="document-item-date">
                        {formatDate(doc.updated_at || doc.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
        
        {/* 文件夹树 */}
        {folderTree && folderTree.length > 0 ? (
          <div className="folder-tree fade-in">
            {/* 检查folderTree的类型，决定是否需要转换 */}
            {typeof folderTree[0] === 'object' && 'type' in folderTree[0] ? (
              // 如果是实际的FolderItem结构，先转换
              renderFolderTree(convertToFolderStructure(folderTree as unknown as FolderItem[]))
            ) : (
              // 如果已经是期望的Folder结构，直接使用
              renderFolderTree(folderTree)
            )}
          </div>
        ) : (
          <div className="empty-state mt-4">
            <p className="text-gray-500 text-center text-sm">暂无文件夹</p>
            <button 
              className="empty-state-action mt-2 mx-auto block"
              onClick={() => onCreateFolder()}
              title="创建文件夹"
            >
              <FaPlus size={14} />
              新建文件夹
            </button>
          </div>
        )}
        
        {/* 无搜索结果或过滤结果提示 */}
        {documents.length === 0 && (
          <div className="empty-state mt-8">
            <FaEdit className="empty-state-icon" />
            <h2 className="empty-state-title">暂无笔记</h2>
            <p className="empty-state-description">
              点击新建笔记开始创作您的第一个笔记
            </p>
          </div>
        )}
      </div>

      {/* 右键菜单 */}
      {contextMenu.show && (
        <div 
          className="context-menu absolute bg-white shadow-lg rounded-md border border-gray-200 py-1 z-50"
          style={{
            left: contextMenu.x,
            top: contextMenu.y
          }}
        >
          {contextMenu.itemType === 'folder' && (
            <>
              <button
                className="context-menu-item px-4 py-2 hover:bg-gray-100 w-full text-left flex items-center"
                onClick={() => {
                  const folder = findFolderInTree(folderTree, contextMenu.itemId);
                  if (folder) {
                    handleRename('folder', contextMenu.itemId!, folder.name);
                  }
                }}
              >
                <FaRename size={14} className="mr-2" />
                重命名
              </button>
              <button
                className="context-menu-item px-4 py-2 hover:bg-gray-100 w-full text-left flex items-center"
                onClick={() => {
                  const folder = findFolderInTree(folderTree, contextMenu.itemId);
                  if (folder) {
                    handleFolderDelete(contextMenu.itemId!, folder.name);
                  }
                }}
              >
                <FaTrash size={14} className="mr-2" />
                删除
              </button>
              <button
                className="context-menu-item px-4 py-2 hover:bg-gray-100 w-full text-left flex items-center"
                onClick={() => onCreateFolder(contextMenu.itemId!)}
              >
                <FaPlus size={14} className="mr-2" />
                新建子文件夹
              </button>
            </>
          )}
          {contextMenu.itemType === 'document' && (
            <>
              <button
                className="context-menu-item px-4 py-2 hover:bg-gray-100 w-full text-left flex items-center"
                onClick={() => {
                  const doc = documents.find(d => d.id === contextMenu.itemId);
                  if (doc) {
                    handleRename('document', contextMenu.itemId!, doc.title || '无标题笔记');
                  }
                }}
              >
                <FaRename size={14} className="mr-2" />
                重命名
              </button>
              <button
                className="context-menu-item px-4 py-2 hover:bg-gray-100 w-full text-left flex items-center"
                onClick={() => {
                  const doc = documents.find(d => d.id === contextMenu.itemId);
                  if (doc) {
                    handleDelete(contextMenu.itemId!, doc.title || '无标题笔记');
                  }
                }}
              >
                <FaTrash size={14} className="mr-2" />
                删除
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default DocumentList;