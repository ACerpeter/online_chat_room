import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createApiResponse, handleApiError } from '@/lib/api-utils'
import { authenticateRequest } from '@/lib/server-auth'
import type { RoomPreviewInfo } from '@/lib/schemas'

export async function GET(request: NextRequest) {
  try {
    // 验证用户认证
    const authResult = await authenticateRequest(request)
    if (!authResult.success) {
      return authResult.error
    }
    
    // 获取所有房间及其最后一条消息
    const rooms = await prisma.room.findMany({
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { updatedAt: 'desc' }
    })
    
    // 转换为 RoomPreviewInfo 格式
    const roomPreviews: RoomPreviewInfo[] = rooms.map((room: any) => ({
      roomId: room.roomId,
      roomName: room.roomName,
      createdBy: room.createdBy, // 包含创建者信息
      lastMessage: room.messages.length > 0 
        ? {
            messageId: room.messages[0].messageId,
            roomId: room.messages[0].roomId,
            sender: room.messages[0].sender,
            content: room.messages[0].content,
            time: room.messages[0].time,
            imageUrl: room.messages[0].imageUrl || undefined
          }
        : null
    }))
    
    return createApiResponse({ rooms: roomPreviews }, '房间列表获取成功')
    
  } catch (error) {
    return handleApiError(error)
  }
}
