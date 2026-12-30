import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Initialize Supabase Admin Client using the Service Role Key
const getAdminClient = () => {
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

// Helper to verify if the requester is the Master Admin
async function verifyMasterAdmin(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return { error: 'No authorization header', status: 401 };

  const token = authHeader.split(' ')[1];
  if (!token) return { error: 'No token provided', status: 401 };

  // Create a regular client to verify the token
  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) return { error: 'Invalid session', status: 401 };
  
  // STRICT CHECK: Only admin@pcfix.com can access this API
  if (user.email !== 'admin@pcfix.com') {
    return { error: 'Unauthorized. Master access required.', status: 403 };
  }

  return { user };
}

export async function GET(request: Request) {
  try {
    const auth = await verifyMasterAdmin(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const supabaseAdmin = getAdminClient();
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
    
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ users });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await verifyMasterAdmin(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const supabaseAdmin = getAdminClient();
    const { id } = await request.json();

    if (!id) return NextResponse.json({ error: 'User ID is required' }, { status: 400 });

    const { data, error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ success: true, user: data.user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await verifyMasterAdmin(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const supabaseAdmin = getAdminClient();
    const { id, deactivate, payment_due } = await request.json();

    if (!id) return NextResponse.json({ error: 'User ID is required' }, { status: 400 });

    const { data: target, error: getErr } = await supabaseAdmin.auth.admin.getUserById(id);
    if (getErr || !target.user) return NextResponse.json({ error: getErr?.message || 'User not found' }, { status: 404 });
    if (target.user.email === 'admin@pcfix.com') {
      return NextResponse.json({ error: 'Cannot modify master admin.' }, { status: 403 });
    }

    const updatePayload: { ban_duration?: string; app_metadata?: Record<string, any> } = {};

    if (typeof deactivate === 'boolean') {
      updatePayload.ban_duration = deactivate ? '876000h' : 'none';
    }

    if (payment_due !== undefined) {
      const nextAppMeta = { ...(target.user.app_metadata || {}) };
      if (payment_due === null) {
        delete nextAppMeta.payment_due;
      } else {
        const amount = Number(payment_due.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          return NextResponse.json({ error: 'Valid positive amount is required' }, { status: 400 });
        }
        nextAppMeta.payment_due = { active: true, amount };
      }
      updatePayload.app_metadata = nextAppMeta;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: 'No valid update fields provided' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(id, updatePayload);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, user: data.user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
