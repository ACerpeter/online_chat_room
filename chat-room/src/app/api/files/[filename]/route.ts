import { NextRequest, NextResponse } from 'next/server';
import { readFile, stat } from 'fs/promises';
import { join } from 'path';
import { authenticateRequest } from '@/lib/server-auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    //验证用户认证（访问文件需要登录）
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return authResult.error;
    }

    const { filename } = await params;
    
    if (!filename) {
      return new NextResponse('Filename is required', { status: 400 });
    }

    // 安全性检查：防止路径遍历攻击
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return new NextResponse('Invalid filename', { status: 400 });
    }

    // 尝试在 images 和 files 目录中查找文件
    const uploadsDir = join(process.cwd(), 'uploads');
    let filePath: string;
    let fileFound = false;

    // 先在 images 目录查找
    const imagePath = join(uploadsDir, 'images', filename);
    try {
      await stat(imagePath);
      filePath = imagePath;
      fileFound = true;
    } catch {
      // 如果在 images 中没找到，尝试 files 目录
      const filesPath = join(uploadsDir, 'files', filename);
      try {
        await stat(filesPath);
        filePath = filesPath;
        fileFound = true;
      } catch {
        // 文件不存在
      }
    }

    if (!fileFound) {
      return new NextResponse('File not found', { status: 404 });
    }

    // 读取文件
    const fileBuffer = await readFile(filePath!);
    
    // 根据文件扩展名设置 Content-Type
    const ext = filename.split('.').pop()?.toLowerCase();
    let contentType = 'application/octet-stream';
    
    const mimeTypes: Record<string, string> = {
      // 图片类型
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml',
      // 文档类型
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      // 文本类型
      txt: 'text/plain',
      json: 'application/json',
      xml: 'application/xml',
      // 压缩文件
      zip: 'application/zip',
      rar: 'application/x-rar-compressed',
      '7z': 'application/x-7z-compressed',
    };

    if (ext && mimeTypes[ext]) {
      contentType = mimeTypes[ext];
    }

    // 返回文件
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'public, max-age=31536000, immutable', // 缓存一年
      },
    });

  } catch (error) {
    console.error('文件访问失败:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
