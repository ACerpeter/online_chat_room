import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createApiResponse, createApiError, handleApiError } from '@/lib/api-utils'
import { verifyToken } from '@/lib/auth-utils'
import { unlink } from 'fs/promises'
import path from 'path'
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library'

export async function POST(request: NextRequest) {
  try {
    // 验证 token
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return createApiError('请提供有效的认证token', 1, 401)
    }
    
    const token = authHeader.substring(7)
    const payload = verifyToken(token)
    if (!payload) {
      return createApiError('token无效或已过期', 1, 401)
    }
    
    const body = await request.json()
    const { roomId } = body
    
    if (!roomId || typeof roomId !== 'number') {
      return createApiError('请提供有效的房间ID', 1, 400)
    }
    
    // 检查房间是否存在
    const existingRoom = await prisma.room.findUnique({
      where: { roomId }
    })
    
    if (!existingRoom) {
      return createApiError('房间不存在', 1, 404)
    }
    
    // 检查权限：只有房间创建者或管理员才能删除房间
    if (existingRoom.createdBy !== payload.username && payload.username !== '管理员') {
      return createApiError('只有房间创建者或管理员才能删除房间', 1, 403)
    }
    
    // 获取房间内所有包含文件的消息
    const messagesWithFiles = await prisma.message.findMany({
      where: {
        roomId,
        OR: [
          { imageUrl: { not: null } },
          { fileUrl: { not: null } }
        ]
      },
      select: {
        imageUrl: true,
        fileUrl: true
      }
    })
    
    // 删除所有相关文件
    const deleteFilePromises: Promise<void>[] = []
    
    for (const message of messagesWithFiles) {
      // 删除图片文件
      if (message.imageUrl) {
        // 从 API 路径中提取文件名：/api/files/filename.png -> filename.png
        const filename = message.imageUrl.split('/').pop()
        if (filename) {
          const imagePath = path.join(process.cwd(), 'uploads', 'images', filename)
          deleteFilePromises.push(
            unlink(imagePath).catch(error => {
              if (error.code === 'ENOENT') {
                console.warn(`图片文件已不存在: ${imagePath}`)
              } else {
                console.warn(`删除图片文件失败: ${imagePath}`, error)
              }
            })
          )
        }
      }
      
      // 删除普通文件
      if (message.fileUrl) {
        // 从 API 路径中提取文件名：/api/files/filename.ext -> filename.ext
        const filename = message.fileUrl.split('/').pop()
        if (filename) {
          const filePath = path.join(process.cwd(), 'uploads', 'files', filename)
          deleteFilePromises.push(
            unlink(filePath).catch(error => {
              if (error.code === 'ENOENT') {
                console.warn(`文件已不存在: ${filePath}`)
              } else {
                console.warn(`删除文件失败: ${filePath}`, error)
              }
            })
          )
        }
      }
    }
    
    // 等待所有文件删除完成（不阻塞房间删除）
    await Promise.allSettled(deleteFilePromises)
    
    // 删除房间（级联删除消息）
    try {
      await prisma.room.delete({
        where: { roomId }
      })
      
      return createApiResponse(null, '房间删除成功')
    } catch (deleteError: unknown) {
      // 处理房间已被删除的情况
      if (deleteError instanceof PrismaClientKnownRequestError && deleteError.code === 'P2025') {
        return createApiResponse(null, '房间已被删除')
      }
      throw deleteError
    }
    
  } catch (error) {
    return handleApiError(error)
  }
}
