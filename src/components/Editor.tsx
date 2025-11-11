import React, { useEffect, useRef, useState } from 'react';
import { Editor as TiptapEditor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import Underline from '@tiptap/extension-underline';
import Heading from '@tiptap/extension-heading';
import BulletList from '@tiptap/extension-bullet-list';
import OrderedList from '@tiptap/extension-ordered-list';
import ListItem from '@tiptap/extension-list-item';
import Code from '@tiptap/extension-code';
import CodeBlock from '@tiptap/extension-code-block';
import Blockquote from '@tiptap/extension-blockquote';
import HardBreak from '@tiptap/extension-hard-break';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import { Document } from '../types';
import { FaBold, FaItalic, FaUnderline, FaHeading, FaListUl, FaListOl, FaCode, FaQuoteRight, FaLink, FaTable, FaImage, FaSave } from 'react-icons/fa';

interface EditorProps {
  document: Document | null;
  onChange: (title: string, content: string) => void;
  onSave: () => void;
}

const Editor: React.FC<EditorProps> = ({ document, onChange, onSave }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const tiptapEditor = useRef<TiptapEditor | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  // 初始化编辑器
  useEffect(() => {
    if (!editorRef.current) return;

    tiptapEditor.current = new TiptapEditor({
      element: editorRef.current,
      extensions: [
        StarterKit,
        Bold,
        Italic,
        Underline,
        Heading.configure({
          levels: [1, 2, 3]
        }),
        BulletList,
        OrderedList,
        ListItem,
        Code,
        CodeBlock,
        Blockquote,
        HardBreak,
        Link.configure({
          protocols: ['http', 'https'],
          openOnClick: true
        }),
        Table.configure({
          resizable: true,
          cellMinWidth: 50
        }),
        TableRow,
        TableCell,
        TableHeader,
        Image.configure({
          allowBase64: true,
          HTMLAttributes: {
            class: 'editor-image'
          }
        })
      ],
      content: '',
      onUpdate: ({ editor }) => {
        setContent(editor.getHTML());
        onChange(title, editor.getHTML());
      }
    });

    return () => {
      if (tiptapEditor.current) {
        tiptapEditor.current.destroy();
      }
    };
  }, []);

  // 加载文档内容
  useEffect(() => {
    if (document && tiptapEditor.current) {
      setTitle(document.title);
      setContent(document.content);
      tiptapEditor.current.commands.setContent(document.content || '');
    } else if (tiptapEditor.current) {
      setTitle('');
      setContent('');
      tiptapEditor.current.commands.setContent('');
    }
  }, [document]);

  // 处理标题变更
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    onChange(e.target.value, content);
  };

  // 工具栏功能
  const toggleBold = () => tiptapEditor.current?.commands.toggleBold();
  const toggleItalic = () => tiptapEditor.current?.commands.toggleItalic();
  const toggleUnderline = () => tiptapEditor.current?.commands.toggleUnderline();
  const toggleHeading = (level: 1 | 2 | 3) => tiptapEditor.current?.commands.toggleHeading({ level });
  const toggleBulletList = () => tiptapEditor.current?.commands.toggleBulletList();
  const toggleOrderedList = () => tiptapEditor.current?.commands.toggleOrderedList();
  const toggleCode = () => tiptapEditor.current?.commands.toggleCode();
  const toggleCodeBlock = () => tiptapEditor.current?.commands.toggleCodeBlock();
  const toggleBlockquote = () => tiptapEditor.current?.commands.toggleBlockquote();
  const insertLink = () => {
    const url = prompt('请输入链接地址:');
    if (url) {
      tiptapEditor.current?.commands.toggleLink({ href: url });
    }
  };
  const insertTable = () => tiptapEditor.current?.commands.insertTable({ rows: 3, cols: 3 });
  const insertImage = () => {
    const url = prompt('请输入图片地址:');
    if (url) {
      tiptapEditor.current?.commands.setImage({ src: url });
    }
  };

  // 获取当前编辑器状态
  const isActive = {
    bold: tiptapEditor.current?.isActive('bold') || false,
    italic: tiptapEditor.current?.isActive('italic') || false,
    underline: tiptapEditor.current?.isActive('underline') || false,
    heading: (level: 1 | 2 | 3) => tiptapEditor.current?.isActive('heading', { level }) || false,
    bulletList: tiptapEditor.current?.isActive('bulletList') || false,
    orderedList: tiptapEditor.current?.isActive('orderedList') || false,
    code: tiptapEditor.current?.isActive('code') || false,
    codeBlock: tiptapEditor.current?.isActive('codeBlock') || false,
    blockquote: tiptapEditor.current?.isActive('blockquote') || false
  };

  return (
    <div className="flex flex-col h-full">
      {/* 标题输入 */}
      <input
        type="text"
        value={title}
        onChange={handleTitleChange}
        placeholder="输入笔记标题..."
        className="editor-title-input"
      />

      {/* 工具栏 */}
      <div className="editor-toolbar">
        {/* 文本格式化 */}
        <div className="editor-toolbar-group">
          <button
            onClick={toggleBold}
            className={`editor-toolbar-button ${isActive.bold ? 'active' : ''}`}
            title="加粗 (Ctrl+B)"
          >
            <FaBold size={18} />
          </button>
          <button
            onClick={toggleItalic}
            className={`editor-toolbar-button ${isActive.italic ? 'active' : ''}`}
            title="斜体 (Ctrl+I)"
          >
            <FaItalic size={18} />
          </button>
          <button
            onClick={toggleUnderline}
            className={`editor-toolbar-button ${isActive.underline ? 'active' : ''}`}
            title="下划线 (Ctrl+U)"
          >
            <FaUnderline size={18} />
          </button>
        </div>
        
        {/* 标题级别 */}
        <div className="editor-toolbar-group">
          <button
            onClick={() => toggleHeading(1)}
            className={`editor-toolbar-button ${isActive.heading(1) ? 'active' : ''}`}
            title="标题 1"
          >
            <FaHeading size={18} className="text-xl" />
          </button>
          <button
            onClick={() => toggleHeading(2)}
            className={`editor-toolbar-button ${isActive.heading(2) ? 'active' : ''}`}
            title="标题 2"
          >
            <FaHeading size={18} className="text-lg" />
          </button>
          <button
            onClick={() => toggleHeading(3)}
            className={`editor-toolbar-button ${isActive.heading(3) ? 'active' : ''}`}
            title="标题 3"
          >
            <FaHeading size={18} className="text-base" />
          </button>
        </div>

        <div className="editor-toolbar-divider"></div>

        {/* 列表 */}
        <div className="editor-toolbar-group">
          <button
            onClick={toggleBulletList}
            className={`editor-toolbar-button ${isActive.bulletList ? 'active' : ''}`}
            title="无序列表"
          >
            <FaListUl size={18} />
          </button>
          <button
            onClick={toggleOrderedList}
            className={`editor-toolbar-button ${isActive.orderedList ? 'active' : ''}`}
            title="有序列表"
          >
            <FaListOl size={18} />
          </button>
        </div>

        <div className="editor-toolbar-divider"></div>

        {/* 代码和引用 */}
        <div className="editor-toolbar-group">
          <button
            onClick={toggleCode}
            className={`editor-toolbar-button ${isActive.code ? 'active' : ''}`}
            title="行内代码"
          >
            <FaCode size={18} />
          </button>
          <button
            onClick={toggleCodeBlock}
            className={`editor-toolbar-button ${isActive.codeBlock ? 'active' : ''}`}
            title="代码块"
          >
            <FaCode size={18} />
            <span className="ml-1 text-xs">{`{}`}</span>
          </button>
          <button
            onClick={toggleBlockquote}
            className={`editor-toolbar-button ${isActive.blockquote ? 'active' : ''}`}
            title="引用"
          >
            <FaQuoteRight size={18} />
          </button>
        </div>

        <div className="editor-toolbar-divider"></div>

        {/* 媒体和链接 */}
        <div className="editor-toolbar-group">
          <button
            onClick={insertLink}
            className="editor-toolbar-button"
            title="插入链接"
          >
            <FaLink size={18} />
          </button>
          <button
            onClick={insertTable}
            className="editor-toolbar-button"
            title="插入表格"
          >
            <FaTable size={18} />
          </button>
          <button
            onClick={insertImage}
            className="editor-toolbar-button"
            title="插入图片"
          >
            <FaImage size={18} />
          </button>
        </div>

        {/* 保存按钮 */}
        <button
          onClick={onSave}
          className="editor-toolbar-button save-button"
          title="保存 (Ctrl+S)"
        >
          <FaSave size={16} />
          <span>保存</span>
        </button>
      </div>

      {/* 编辑器内容 */}
      <div className="editor-content">
        <div className="editor-content-inner">
          <div ref={editorRef} className="min-h-full focus:outline-none" />
        </div>
      </div>
    </div>
  );
};

export default Editor;