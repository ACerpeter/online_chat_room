import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { UserRegisArgs, UserRegisRes, ApiResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    const body: UserRegisArgs = await request.json();
    const { user, passWord } = body;

    // 验证输入参数
    if (!user || !passWord) {
      return NextResponse.json({
        message: '用户名和密码不能为空',
        code: 1,
        data: { status: 2 }
      } as ApiResponse<UserRegisRes>, { status: 400 });
    }

    // 检查用户名是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { username: user }
    });

    if (existingUser) {
      return NextResponse.json({
        message: '用户名已存在',
        code: 1,
        data: { status: 1 }
      } as ApiResponse<UserRegisRes>, { status: 409 });
    }

    // 加密密码
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(passWord, saltRounds);

    // 创建新用户
    await prisma.user.create({
      data: {
        username: user,
        password: hashedPassword
      }
    });

    return NextResponse.json({
      message: '注册成功',
      code: 0,
      data: { status: 0 }
    } as ApiResponse<UserRegisRes>, { status: 201 });

  } catch (error) {
    console.error('注册失败:', error);
    return NextResponse.json({
      message: '注册失败',
      code: 1,
      data: { status: 2 }
    } as ApiResponse<UserRegisRes>, { status: 500 });
  }
}
