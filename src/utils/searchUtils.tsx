import React from 'react';
import type { Document } from '../types';

// 搜索工具函数

/**
 * 在文本中高亮显示搜索关键词
 * @param text 原始文本
 * @param query 搜索关键词
 * @returns 包含高亮标记的JSX元素
 */
export const highlightText = (text: string, query: string): React.ReactNode => {
  if (!query || !text) {
    return text;
  }

  const lowerQuery = query.toLowerCase();
  const lowerText = text.toLowerCase();
  const result = [];
  let lastIndex = 0;
  
  // 查找所有匹配的位置
  let matchIndex = lowerText.indexOf(lowerQuery);
  
  while (matchIndex !== -1) {
    // 添加匹配前的文本
    if (matchIndex > lastIndex) {
      result.push(
        <React.Fragment key={`normal-${lastIndex}`}>
          {text.substring(lastIndex, matchIndex)}
        </React.Fragment>
      );
    }
    
    // 添加高亮的匹配文本
    result.push(
      <mark 
        key={`highlight-${matchIndex}`} 
        className="search-highlight"
      >
        {text.substring(matchIndex, matchIndex + query.length)}
      </mark>
    );
    
    lastIndex = matchIndex + query.length;
    matchIndex = lowerText.indexOf(lowerQuery, lastIndex);
  }
  
  // 添加最后剩余的文本
  if (lastIndex < text.length) {
    result.push(
      <React.Fragment key={`normal-end`}>
        {text.substring(lastIndex)}
      </React.Fragment>
    );
  }
  
  return result;
};

/**
 * 从HTML内容中提取纯文本并生成摘要
 * @param html HTML内容
 * @param maxLength 摘要最大长度
 * @returns 纯文本摘要
 */
export const getTextSummaryFromHtml = (html: string, maxLength: number = 100): string => {
  const temp = document.createElement('div');
  temp.innerHTML = html;
  const text = temp.textContent || temp.innerText || '';
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
};

/**
 * 搜索文档并返回带有匹配信息的结果
 * @param documents 文档数组
 * @param query 搜索关键词
 * @returns 搜索结果数组
 */
export const searchDocumentsWithMatchInfo = (
  documents: Document[], 
  query: string
): Document[] => {
  if (!query.trim()) {
    return documents;
  }
  
  const lowerQuery = query.toLowerCase();
  
  return documents.filter(doc => {
    const titleMatch = doc.title?.toLowerCase().includes(lowerQuery) || false;
    const contentMatch = doc.content?.toLowerCase().includes(lowerQuery) || false;
    const tagsMatch = doc.tags?.some((tag: string) => tag.toLowerCase().includes(lowerQuery)) || false;
    
    return titleMatch || contentMatch || tagsMatch;
  });
};