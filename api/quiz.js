// Fonction serverless (Vercel). La clé API reste côté serveur : variable ANTHROPIC_API_KEY.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST uniquement" });
  const topic = String((req.body && req.body.topic) || "").trim();
  if (!topic || topic.length > 120) return res.status(400).json({ error: "Sujet invalide" });

  const prompt = `Sujet : « ${topic} ». Une personne vient de passer 15 minutes à faire des recherches intenses dessus.
Crée un quiz en français de 8 questions sur les faits essentiels et vérifiables de ce sujet :
- 5 QCM (4 choix, un seul correct)
- 3 questions dont la réponse est UN SEUL mot ou nom propre, sans ambiguïté d'écriture, avec d'éventuelles variantes acceptées.
Réponds UNIQUEMENT par du JSON, sans texte autour, de la forme :
{"questions":[
 {"type":"qcm","q":"...","choices":["a","b","c","d"],"answer":0,"explication":"..."},
 {"type":"mot","q":"...","answer":"...","alt":["..."],"explication":"..."}
]}
Place les 5 QCM d'abord, puis les 3 questions à un mot. Varie la position de la bonne réponse.`;

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: "Erreur API", detail: data });
    const text = data.content.map((b) => b.text || "").join("").replace(/```json|```/g, "").trim();
    const quiz = JSON.parse(text);
    if (!Array.isArray(quiz.questions) || !quiz.questions.length) throw new Error("format");
    return res.status(200).json(quiz);
  } catch (e) {
    return res.status(500).json({ error: "Impossible de générer le quiz" });
  }
}
