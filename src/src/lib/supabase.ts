import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kgolppwnzuwjzthxcrep.supabase.co';
const supabaseAnonKey = 'sb_publishable_iWLugup0QHKc7Kstjc0JVA_R9XAOJjB';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);