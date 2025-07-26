// @ts-ignore
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { establishment_id } = await req.json();

    if (!establishment_id) {
      return new Response(JSON.stringify({ error: 'establishment_id is required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabaseAdmin = createClient(
      // @ts-ignore
      Deno.env.get('SUPABASE_URL') ?? '',
      // @ts-ignore
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify if the current user is an admin or the owner of the establishment
    const token = req.headers.get('Authorization')?.split(' ')[1];
    if (!token) {
      return new Response(JSON.stringify({ error: 'Authorization token missing' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const { data: user, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized', details: userError?.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const currentUserId = user.user.id;

    // Check user's role from profiles table
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', currentUserId)
      .single();

    if (profileError || !profileData) {
      return new Response(JSON.stringify({ error: 'Profile not found or error fetching role', details: profileError?.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }

    const isAdminUser = profileData.role === 'Су-шеф' || profileData.role === 'Шеф повар';

    // Check if the current user is the owner of the establishment
    const { data: establishmentOwnerData, error: establishmentOwnerError } = await supabaseAdmin
      .from('establishments')
      .select('owner_id')
      .eq('id', establishment_id)
      .single();

    if (establishmentOwnerError || !establishmentOwnerData) {
      return new Response(JSON.stringify({ error: 'Establishment not found or error fetching owner', details: establishmentOwnerError?.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }

    const isOwner = establishmentOwnerData.owner_id === currentUserId;

    if (!isAdminUser && !isOwner) {
      return new Response(JSON.stringify({ error: 'Forbidden: You are neither an admin nor the owner of this establishment.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }

    // Start deletion process
    // 1. Unlink profiles from this establishment
    const { error: unlinkError } = await supabaseAdmin
      .from('profiles')
      .update({ establishment_id: null })
      .eq('establishment_id', establishment_id);
    if (unlinkError) throw unlinkError;

    // 2. Delete requests
    const { error: requestsError } = await supabaseAdmin
      .from('requests')
      .delete()
      .eq('establishment_id', establishment_id);
    if (requestsError) throw requestsError;

    // 3. Delete write-offs
    const { error: writeOffsError } = await supabaseAdmin
      .from('write_offs')
      .delete()
      .eq('establishment_id', establishment_id);
    if (writeOffsError) throw writeOffsError;

    // 4. Delete master items
    const { error: masterItemsError } = await supabaseAdmin
      .from('master_items')
      .delete()
      .eq('establishment_id', establishment_id);
    if (masterItemsError) throw masterItemsError;

    // 5. Delete the establishment itself
    const { error: establishmentError } = await supabaseAdmin
      .from('establishments')
      .delete()
      .eq('id', establishment_id);
    if (establishmentError) throw establishmentError;

    return new Response(JSON.stringify({ message: 'Establishment and all associated data deleted successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    console.error('Unexpected error in delete-establishment-and-data:', error);
    return new Response(JSON.stringify({ error: error.message || 'Unknown error' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});