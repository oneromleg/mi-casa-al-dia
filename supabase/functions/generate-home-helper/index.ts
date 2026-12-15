Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const bodyData = await req.json();
    const prompt = bodyData.prompt;
    const language = bodyData.language;
    const apiKey = Deno.env.get('GEMINI_API_KEY');

    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=" + apiKey;

    const requestBody = {
      contents: [{ parts: [{ text: prompt }] }],
      systemInstruction: {
        parts: [{ text: `Eres un asistente experto en el hogar. Ayudas a organizar tareas, limpiezas, gastos y mantenimiento. Sé breve y práctico. Responde siempre en el idioma del usuario (código: ${language}).` }]
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();
    console.log(JSON.stringify(data));
    let result = 'No he podido generar una respuesta.';
    if (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
      result = data.candidates[0].content.parts[0].text;
    }

    return new Response(JSON.stringify({ result: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400
    });
  }
});
