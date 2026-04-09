// Test script to verify Supabase configuration
const { createClient } = require('@supabase/supabase-js');

// New Supabase configuration
const yiyaSupabaseUrl = 'https://roirzaisooyvptfsjqyd.supabase.co';
const yiyaSupabaseAnonKey = 'sb_publishable_ioiuRfY1JOIdAFQ-hhnjSA_SBAvCdcZ';

// Old Supabase configuration (for comparison)
const oldSupabaseUrl = 'https://bnawgywaqxocptjkojeb.supabase.co';
const oldSupabaseAnonKey = 'sb_publishable_EY5HT357wncVsGOTVNWc6g_JqTZDDF1';

console.log('=== Supabase Configuration Test ===');
console.log('New URL:', yiyaSupabaseUrl);
console.log('New Key:', yiyaSupabaseAnonKey);
console.log('Old URL:', oldSupabaseUrl);
console.log('Old Key:', oldSupabaseAnonKey);

// Test new configuration
console.log('\n=== Testing New Configuration ===');
try {
  const newClient = createClient(yiyaSupabaseUrl, yiyaSupabaseAnonKey);
  console.log('✓ New client created successfully');
  console.log('New client URL:', newClient.supabaseUrl);
} catch (error) {
  console.error('✗ Failed to create new client:', error.message);
}

// Test old configuration
console.log('\n=== Testing Old Configuration ===');
try {
  const oldClient = createClient(oldSupabaseUrl, oldSupabaseAnonKey);
  console.log('✓ Old client created successfully');
  console.log('Old client URL:', oldClient.supabaseUrl);
} catch (error) {
  console.error('✗ Failed to create old client:', error.message);
}

console.log('\n=== Test Complete ===');
