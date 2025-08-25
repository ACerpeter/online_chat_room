import { NextResponse } from 'next/server'
import type { ApiResponse } from './schemas'

export function createApiResponse<T>(
  data: T,
  message: string = 'Success',
  code: number = 0
): NextResponse<ApiResponse<T>> {
  return NextResponse.json({
    message,
    code,
    data
  })
}

export function createApiError(
  message: string,
  code: number = 1,
  status: number = 400
): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      message,
      code,
      data: null
    },
    { status }
  )
}

export function handleApiError(error: unknown): NextResponse<ApiResponse<null>> {
  console.error('API Error:', error)
  
  if (error instanceof Error) {
    return createApiError(error.message, 1, 500)
  }
  
  return createApiError('Internal server error', 1, 500)
}
