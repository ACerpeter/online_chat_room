import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { ApiResponse } from '@/types/api';
import { authenticateRequest } from '@/lib/server-auth';

export async function POST(request: NextRequest) {
  try {
    // 验证用户认证
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return authResult.error;
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({
        message: '没有找到文件',
        code: 1,
        data: null
      } as ApiResponse, { status: 400 });
    }

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({
        message: '只支持图片文件',
        code: 1,
        data: null
      } as ApiResponse, { status: 400 });
    }

    // 验证文件大小 (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({
        message: '文件大小不能超过5MB',
        code: 1,
        data: null
      } as ApiResponse, { status: 400 });
    }

    // 生成唯一文件名，保留原始文件名
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2);
    // 清理原始文件名，移除可能的特殊字符
    const cleanOriginalName = file.name.replace(/[^a-zA-Z0-9.\-_\u4e00-\u9fa5]/g, '_');
    const fileName = `${timestamp}_${randomString}_${cleanOriginalName}`;

    // 确保uploads/images目录存在
    const uploadsDir = join(process.cwd(), 'uploads', 'images');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // 目录可能已存在，忽略错误
    }

    // 保存文件
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const filePath = join(uploadsDir, fileName);
    
    await writeFile(filePath, buffer);

    // 返回通过文件服务API访问的URL
    const imageUrl = `/api/files/${fileName}`;

    return NextResponse.json({
      message: '文件上传成功',
      code: 0,
      data: { imageUrl }
    } as ApiResponse<{ imageUrl: string }>, { status: 200 });

  } catch (error) {
    console.error('文件上传失败:', error);
    return NextResponse.json({
      message: '文件上传失败',
      code: 1,
      data: null
    } as ApiResponse, { status: 500 });
  }
}
