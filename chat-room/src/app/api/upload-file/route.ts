import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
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
        code: 1,
        message: '没有选择文件'
      });
    }

    // 检查文件大小 (限制为 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({
        code: 1,
        message: '文件大小不能超过 10MB'
      });
    }

    // 生成唯一文件名，保留原始文件名
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    // 清理原始文件名，移除可能的特殊字符
    const cleanOriginalName = file.name.replace(/[^a-zA-Z0-9.\-_\u4e00-\u9fa5]/g, '_');
    const filename = `${timestamp}_${randomString}_${cleanOriginalName}`;

    // 确保 uploads/files 目录存在
    const uploadsDir = path.join(process.cwd(), 'uploads', 'files');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // 目录可能已存在，忽略错误
    }

    // 获取文件内容
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 保存文件到 uploads/files 目录
    const uploadPath = path.join(uploadsDir, filename);
    await writeFile(uploadPath, buffer);

    // 返回通过文件服务API访问的URL
    const fileUrl = `/api/files/${filename}`;

    return NextResponse.json({
      code: 0,
      message: '文件上传成功',
      data: {
        fileUrl,
        originalName: file.name,
        size: file.size
      }
    });

  } catch (error) {
    console.error('文件上传失败:', error);
    return NextResponse.json({
      code: 1,
      message: '文件上传失败'
    });
  }
}
