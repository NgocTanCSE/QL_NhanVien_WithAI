'use client';

import React, { useState, useCallback } from 'react';
import { Bold, Italic, List, ListOrdered, Link as LinkIcon, Undo, Redo, Heading1, Heading2, Code } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function RichTextEditor({ value, onChange, placeholder, className }: RichTextEditorProps) {
  const [history, setHistory] = useState<string[]>([value || '']);
  const [historyIndex, setHistoryIndex] = useState(0);

  const updateValue = useCallback((newValue: string) => {
    onChange(newValue);
    setHistory(prev => [...prev.slice(0, historyIndex + 1), newValue]);
    setHistoryIndex(prev => prev + 1);
  }, [onChange, historyIndex]);

  const insertMarkdown = useCallback((prefix: string, suffix: string = '') => {
    const textarea = document.querySelector('[data-rich-editor]') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    const newText = value.substring(0, start) + prefix + selectedText + suffix + value.substring(end);

    updateValue(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 0);
  }, [value, updateValue]);

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1);
      onChange(history[historyIndex - 1]);
    }
  }, [history, historyIndex, onChange]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(prev => prev + 1);
      onChange(history[historyIndex + 1]);
    }
  }, [history, historyIndex, onChange]);

  return (
    <div className={cn('border border-input rounded-xl bg-white overflow-hidden flex flex-col focus-within:ring-1 focus-within:ring-indigo-500 transition-shadow', className)}>
      <div className="flex flex-wrap items-center gap-1 p-1.5 border-b border-input bg-gray-50/50">
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('**', '**')} title="In dam">
          <Bold className="w-4 h-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('*', '*')} title="In nghieng">
          <Italic className="w-4 h-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('`', '`')} title="Code">
          <Code className="w-4 h-4" />
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('# ')} title="Heading 1">
          <Heading1 className="w-4 h-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('## ')} title="Heading 2">
          <Heading2 className="w-4 h-4" />
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('\n- ')} title="Danh sach">
          <List className="w-4 h-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => insertMarkdown('\n1. ')} title="Danh sach so">
          <ListOrdered className="w-4 h-4" />
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-[#1C1C1C]/60"
          onClick={() => {
            const url = window.prompt('Nhap URL:');
            if (url) insertMarkdown('[', `](${url})`);
          }}
          title="Them Link"
        >
          <LinkIcon className="w-4 h-4" />
        </Button>
        <div className="flex-1" />
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/40" onClick={handleUndo} disabled={historyIndex === 0} title="Hoan tac">
          <Undo className="w-3.5 h-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/40" onClick={handleRedo} disabled={historyIndex === history.length - 1} title="Lam lai">
          <Redo className="w-3.5 h-3.5" />
        </Button>
      </div>

      <textarea
        data-rich-editor
        value={value || ''}
        onChange={(e) => updateValue(e.target.value)}
        placeholder={placeholder || 'Nhap noi dung...'}
        className="min-h-[150px] max-h-[400px] overflow-y-auto p-4 text-sm outline-none resize-none font-mono text-[#1C1C1C] placeholder:text-[#1C1C1C]/30"
      />
    </div>
  );
}
