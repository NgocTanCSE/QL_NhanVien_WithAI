'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Edit2, Trash2, Save, FileText, Loader2 } from 'lucide-react';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function AdminPostsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    category: 'announcement',
    excerpt: '',
    content: '',
    status: 'DRAFT',
  });

  const { data: posts, isLoading } = useQuery<any[]>({
    queryKey: ['admin-posts'],
    queryFn: async () => {
      const res = await api.get('/posts');
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/posts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-posts'] });
      toast.success('Đã đăng bài viết mới');
      setIsModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => api.put(`/posts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-posts'] });
      toast.success('Đã cập nhật bài viết');
      setIsModalOpen(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-posts'] });
      toast.success('Đã xóa bài viết');
    }
  });

  const handleOpenCreate = () => {
    setEditingPost(null);
    setFormData({ title: '', category: 'announcement', excerpt: '', content: '', status: 'DRAFT' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (post: any) => {
    setEditingPost(post);
    setFormData({
      title: post.title,
      category: post.category,
      excerpt: post.excerpt || '',
      content: post.content,
      status: post.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPost) {
      updateMutation.mutate({ id: editingPost.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const filteredPosts = posts?.filter(post => 
    post.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Quản Lý Nội Dung</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Bài viết, Thông báo nội bộ</p>
        </div>
        <Button 
          onClick={handleOpenCreate}
          className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-6 h-10 font-bold text-xs uppercase tracking-widest flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Tạo bài viết
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
          <Input 
            placeholder="Tìm kiếm bài viết..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-10 bg-white border-[#1C1C1C]/5 rounded-xl text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1C1C]/5 text-[10px] font-bold uppercase tracking-widest">
                <th className="px-6 py-4">Tiêu đề</th>
                <th className="px-6 py-4">Chuyên mục</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4">Tác giả</th>
                <th className="px-6 py-4">Ngày tạo</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm">Đang tải dữ liệu...</td></tr>
              ) : filteredPosts?.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm">Không có bài viết nào.</td></tr>
              ) : (
                filteredPosts?.map((post) => (
                  <tr key={post.id} className="hover:bg-[#F7F9FB] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-[#1C1C1C] text-sm overflow-hidden text-ellipsis max-w-xs whitespace-nowrap">{post.title}</div>
                      <div className="text-xs text-[#1C1C1C]/40 font-medium overflow-hidden text-ellipsis max-w-xs whitespace-nowrap">{post.excerpt || 'Không có tóm tắt'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700">
                        {post.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${post.status === 'PUBLISHED' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {post.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-semibold text-[#1C1C1C]">{post.author?.fullName || post.author?.email || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-medium text-[#1C1C1C]/60">{new Date(post.createdAt).toLocaleDateString('vi-VN')}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(post)} className="h-8 w-8 text-[#1C1C1C]/40 hover:bg-[#E5ECF6] hover:text-[#1C1C1C]">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(post.id)} className="h-8 w-8 text-red-500/40 hover:bg-red-50 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[700px] rounded-[24px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editingPost ? 'Sửa bài viết' : 'Tạo bài viết mới'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Tiêu đề</Label>
                <Input id="title" required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Chuyên mục</Label>
                  <select id="category" className="flex h-10 w-full border border-input rounded-md px-3 py-2 text-sm" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                    <option value="announcement">Thông báo</option>
                    <option value="blog">Tin tức / Blog</option>
                    <option value="policy">Chính sách</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Trạng thái</Label>
                  <select id="status" className="flex h-10 w-full border border-input rounded-md px-3 py-2 text-sm" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                    <option value="DRAFT">Bản nháp</option>
                    <option value="PUBLISHED">Công khai</option>
                    <option value="ARCHIVED">Lưu trữ</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="excerpt">Tóm tắt ngắn</Label>
                <Textarea id="excerpt" rows={2} value={formData.excerpt} onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Nội dung (Hỗ trợ HTML)</Label>
                <Textarea id="content" required rows={10} value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="bg-[#1C1C1C] text-white">
                {(createMutation.isPending || updateMutation.isPending) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                Lưu bài viết
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title="Xóa bài viết"
        description="Bạn có chắc chắn muốn xóa bài viết này? Hành động này không thể hoàn tác."
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
