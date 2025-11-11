import React, { useState, useEffect } from 'react';
import { Document, Tag, Folder } from '../types';
import { FaFolder, FaTag, FaCheck, FaTimes } from 'react-icons/fa';

interface DocumentFormProps {
  document: Document | null;
  folders: Folder[];
  tags: Tag[];
  onUpdateMetadata: (folderId: number | null, tags: string[]) => void;
  onCreateFolder: (parentId?: number | null) => void;
  onCreateTag: (name: string) => Promise<Tag>;
}

const DocumentForm: React.FC<DocumentFormProps> = ({
  document,
  folders,
  tags,
  onUpdateMetadata,
  onCreateFolder,
  onCreateTag
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showTagInput, setShowTagInput] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [showFolderSelect, setShowFolderSelect] = useState(false);

  // 格式化文件夹树，添加缩进显示层次结构
  const formatFolderTree = (folders: Folder[], level = 0): Array<{id: number | null, name: string, level: number}> => {
    let result: Array<{id: number | null, name: string, level: number}> = [];
    
    // 添加根目录选项
    if (level === 0) {
      result.push({ id: null, name: '根目录', level: 0 });
    }
    
    folders.forEach(folder => {
      result.push({ id: folder.id, name: folder.name, level: level + 1 });
      
      if (folder.subfolders && folder.subfolders.length > 0) {
        result = [...result, ...formatFolderTree(folder.subfolders, level + 1)];
      }
    });
    
    return result;
  };

  // 加载文档元数据
  useEffect(() => {
    if (document) {
      setSelectedFolderId(document.folderId || null);
      setSelectedTags(document.tags || []);
    } else {
      setSelectedFolderId(null);
      setSelectedTags([]);
    }
  }, [document]);

  // 处理文件夹变更
  const handleFolderChange = (folderId: number | null) => {
    setSelectedFolderId(folderId);
    if (document) {
      onUpdateMetadata(folderId, selectedTags);
    }
  };

  // 处理标签变更
  const handleTagToggle = (tagName: string) => {
    const newTags = selectedTags.includes(tagName)
      ? selectedTags.filter(tag => tag !== tagName)
      : [...selectedTags, tagName];
    setSelectedTags(newTags);
    if (document) {
      onUpdateMetadata(selectedFolderId, newTags);
    }
  };

  // 添加新标签
  const handleAddTag = async () => {
    const trimmedTag = newTag.trim();
    if (trimmedTag && !tags.some(tag => tag.name === trimmedTag)) {
      await onCreateTag(trimmedTag);
      const newTags = [...selectedTags, trimmedTag];
      setSelectedTags(newTags);
      if (document) {
        onUpdateMetadata(selectedFolderId, newTags);
      }
    }
    setNewTag('');
    setShowTagInput(false);
  };

  // 处理输入框按键事件
  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (showTagInput) {
        setShowTagInput(false);
        setNewTag('');
      }
    }
  };

  // 处理新建文件夹
  const handleCreateNewFolder = () => {
    onCreateFolder(selectedFolderId);
    setShowFolderSelect(false);
  };

  // 获取当前选中的文件夹名称
  const getSelectedFolderName = () => {
    if (selectedFolderId === null) {
      return '根目录';
    }
    const folder = folders.find(f => f.id === selectedFolderId);
    return folder ? folder.name : '未分类';
  };

  return (
    <div className="p-4 bg-white h-full flex flex-col shadow-sm">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">笔记属性</h3>

      {/* 文件夹选择 */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <FaFolder size={16} className="text-gray-600" />
          <label className="font-medium text-gray-700">文件夹</label>
        </div>

        <div className="mb-2">
          <div className="relative">
            <button
              onClick={() => setShowFolderSelect(!showFolderSelect)}
              className="w-full text-left px-4 py-2 border border-gray-300 rounded-md bg-white hover:bg-gray-50 transition-colors flex items-center justify-between"
            >
              <span className="text-sm text-gray-700">{getSelectedFolderName()}</span>
              <span className="text-gray-400">▼</span>
            </button>
            
            {showFolderSelect && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                {formatFolderTree(folders).map((item) => (
                  <button
                    key={item.id || 'root'}
                    onClick={() => {
                      handleFolderChange(item.id);
                      setShowFolderSelect(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors flex items-center justify-between
                      ${selectedFolderId === item.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'}
                    `}
                    style={{ paddingLeft: `${16 + item.level * 12}px` }}
                  >
                    <span>{item.name}</span>
                    {selectedFolderId === item.id && <FaCheck size={12} className="text-blue-500" />}
                  </button>
                ))}
                <div className="border-t border-gray-200 p-2">
                  <button
                    onClick={handleCreateNewFolder}
                    className="w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 transition-colors flex items-center"
                  >
                    <span className="mr-2">+</span>
                    <span>新建文件夹</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 优化样式的分隔线 */}
      <div className="h-px bg-gray-200 my-4"></div>

      {/* 标签选择 */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <FaTag size={16} className="text-gray-600" />
            <label className="font-medium text-gray-700">标签</label>
          </div>

          <div className="flex flex-wrap gap-2 mb-2">
            {tags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => handleTagToggle(tag.name)}
                className={`px-3 py-1.5 text-sm rounded-full transition-colors flex items-center gap-1
                  ${selectedTags.includes(tag.name)
                    ? 'bg-green-100 text-green-700 border border-green-300'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'}
                `}
              >
                {tag.name}
                {selectedTags.includes(tag.name) && (
                  <span className="text-xs">
                    <FaCheck size={10} />
                  </span>
                )}
              </button>
            ))}

            {showTagInput ? (
              <div className="flex items-center border border-gray-300 rounded-full overflow-hidden">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => handleKeyPress(e, handleAddTag)}
                  placeholder="输入新标签"
                  className="px-3 py-1.5 text-sm focus:outline-none"
                  autoFocus
                />
                <button
                  onClick={handleAddTag}
                  className="p-1.5 bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                  title="确认"
                >
                  <FaCheck size={14} />
                </button>
                <button
                  onClick={() => {
                    setShowTagInput(false);
                    setNewTag('');
                  }}
                  className="p-1.5 bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors"
                  title="取消"
                >
                  <FaTimes size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowTagInput(true)}
                className="px-3 py-1.5 text-sm bg-white text-gray-500 border border-dashed border-gray-300 rounded-full hover:bg-gray-50 transition-colors"
              >
                + 添加标签
              </button>
            )}
          </div>

          {/* 提示信息 */}
          {selectedTags.length === 0 && (
            <p className="text-xs text-gray-500 mt-2">
              添加标签可以帮助您更好地组织和查找笔记
            </p>
          )}
        </div>
    </div>
  );
};

export default DocumentForm;