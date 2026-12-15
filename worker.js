
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method !== "POST") {
      return Response.json(
        { success: false, error: "Gunakan metode POST" },
        { headers: cors }
      );
    }

    try {
      const { imageBase64, mimeType, question } = await request.json();

      if (!imageBase64) {
        return Response.json(
          { success: false, error: "Foto tanaman belum dikirim" },
          { status: 400, headers: cors }
        );
      }

      const prompt = `
Anda adalah AI Dokter Tanaman Cabai.
Analisis foto tanaman cabai dengan teliti.

Periksa kemungkinan:
1. Penyakit tanaman.
2. Serangan hama.
3. Kekurangan unsur hara.
4. Gejala dan kemungkinan penyebab.
5. Cara penanganan dan pencegahan.
6. Bahan aktif pestisida yang mungkin sesuai.

Jangan memastikan diagnosis jika bukti foto belum cukup.
Jangan mengarang merek, dosis, atau klaim pendaftaran pestisida.
Sarankan mengikuti label resmi produk dan aturan setempat.

Pertanyaan tambahan: ${question || "Analisis kondisi tanaman ini."}
`;

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType || "image/jpeg",
                    data: imageBase64
                  }
                }
              ]
            }]
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message || "Gagal menghubungi Gemini"
        );
      }

      const answer =
        result.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("\n") || "Belum ada hasil analisis.";

      return Response.json(
        { success: true, answer },
        { headers: cors }
      );

    } catch (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500, headers: cors }
      );
    }
  }
};
