import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // TEMPORAL (mientras el rate limit de emails de Supabase bloquea el magic
  // link): en vez de exigir login, creamos una sesión anónima real la
  // primera vez. auth.uid() sigue existiendo y RLS se sigue aplicando igual;
  // solo se salta la pantalla de /login. Revertir antes de producción.
  //
  // Usamos getSession() (solo lee la cookie, sin red) en vez de getUser()
  // (valida contra el servidor de Auth en cada navegación) porque aquí solo
  // decidimos si hace falta crear una sesión, no autorizamos nada; la
  // verificación real sigue pasando por getCurrentUserId() -> getUser() en
  // cada server action.
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error("No se pudo crear sesión anónima:", error.message);
    }
  }

  return supabaseResponse;
}
