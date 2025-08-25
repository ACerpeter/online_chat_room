import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { UserLoginArgs, UserLoginRes, ApiResponse } from '@/types/api';
import { generateToken } from '@/lib/auth-utils';

export async function POST(request: NextRequest) {
  try {
    const body: UserLoginArgs = await request.json();
    const { user, passWord } = body;

    // 验证输入参数
    if (!user || !passWord) {
      return NextResponse.json({
        message: '用户名和密码不能为空',
        code: 1,
        data: { status: 1, token: '' }
      } as ApiResponse<UserLoginRes>, { status: 400 });
    }

    // 查找用户
    const existingUser = await prisma.user.findUnique({
      where: { username: user }
    });

    if (!existingUser) {
      return NextResponse.json({
        message: '用户名或密码错误',
        code: 1,
        data: { status: 1, token: '' }
      } as ApiResponse<UserLoginRes>, { status: 401 });
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(passWord, existingUser.password);

    if (!isPasswordValid) {
      return NextResponse.json({
        message: '用户名或密码错误',
        code: 1,
        data: { status: 1, token: '' }
      } as ApiResponse<UserLoginRes>, { status: 401 });
    }

    // 生成JWT token
    const token = generateToken(existingUser.id, existingUser.username);

    // 将token保存到数据库中
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { token }
    });

    return NextResponse.json({
      message: '登录成功',
      code: 0,
      data: { status: 0, token }
    } as ApiResponse<UserLoginRes>, { status: 200 });

  } catch (error) {
    console.error('登录失败:', error);
    return NextResponse.json({
      message: '登录失败',
      code: 1,
      data: { status: 1, token: '' }
    } as ApiResponse<UserLoginRes>, { status: 500 });
  }
}
