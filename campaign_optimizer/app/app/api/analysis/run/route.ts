// Legacy API route - redirects to new comprehensive analysis
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Redirect to new comprehensive analysis endpoint
    const response = await fetch(`${request.nextUrl.origin}/api/analysis/comprehensive`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const result = await response.json();
    return NextResponse.json(result, { status: response.status });

  } catch (error) {
    console.error('Legacy analysis route error:', error);
    return NextResponse.json(
      { 
        error: 'Analysis failed', 
        details: error instanceof Error ? error.message : 'Unknown error',
        redirect: 'Please use /api/analysis/comprehensive'
      },
      { status: 500 }
    );
  }
}
