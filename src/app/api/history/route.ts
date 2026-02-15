import { NextResponse } from 'next/server';

declare global {
  var analysisHistory: any[];
}

export async function GET() {
  try {
    const history = global.analysisHistory || [];
    return NextResponse.json({ history });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}