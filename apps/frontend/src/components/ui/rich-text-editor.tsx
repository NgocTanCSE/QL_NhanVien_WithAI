'use client';

import React, { useRef, useEffect } from 'react';
import { Bold, Italic, List, ListOrdered, Link as LinkIcon, Undo, Redo } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Initialize value only once or when it forcefully changes outside (e.g. edit mode open)
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleInput();
  };

  return (
    <div className="border border-input rounded-xl bg-white overflow-hidden flex flex-col focus-within:ring-1 focus-within:ring-indigo-500 transition-shadow">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-1.5 border-b border-input bg-gray-50/50">
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => execCommand('bold')} title="In đậm">
          <Bold className="w-4 h-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => execCommand('italic')} title="In nghiêng">
          <Italic className="w-4 h-4" />
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => execCommand('insertUnorderedList')} title="Danh sách">
          <List className="w-4 h-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/60" onClick={() => execCommand('insertOrderedList')} title="Danh sách số">
          <ListOrdered className="w-4 h-4" />
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          className="h-8 w-8 p-0 text-[#1C1C1C]/60" 
          onClick={() => {
            const url = window.prompt('Nhập URL đường dẫn:');
            if (url) execCommand('createLink', url);
          }} 
          title="Thêm Link"
        >
          <LinkIcon className="w-4 h-4" />
        </Button>
        <div className="flex-1" />
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/40" onClick={() => execCommand('undo')} title="Hoàn tác">
          <Undo className="w-3.5 h-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#1C1C1C]/40" onClick={() => execCommand('redo')} title="Làm lại">
          <Redo className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Editor Area */}
      <div 
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="min-h-[150px] max-h-[400px] overflow-y-auto p-4 text-sm outline-none prose prose-sm max-w-none text-[#1C1C1C] cursor-text"
        data-placeholder={placeholder}
      />
    </div>
  );
}
