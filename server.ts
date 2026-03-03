import express from "express";
import { createServer as createViteServer } from "vite";
import OpenAI from "openai";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

// Helper to get OpenAI client with optional dynamic key
function getOpenAI(dynamicKey?: string) {
  const apiKey = dynamicKey || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set.");
  }
  return new OpenAI({ apiKey });
}

// API Routes
app.get("/api/word", async (req, res) => {
  const { level = "Intermedio", topic, subtopic, model = "gpt-4o-mini" } = req.query;
  const userApiKey = req.headers["x-openai-key"] as string;
  
  try {
    const openai = getOpenAI(userApiKey);
    
    let systemPrompt = `Eres un experto lingüista y profesor técnico. Tu tarea es generar una palabra de vocabulario para un estudiante de nivel: ${level}.`;
    
    if (topic) {
      systemPrompt += `\n\nCONTEXTO TÉCNICO OBLIGATORIO: La palabra DEBE pertenecer estrictamente al campo de "${topic}"${subtopic ? `, subtema "${subtopic}"` : ''}. 
      BAJO NINGUNA CIRCUNSTANCIA generes palabras generales como "casa", "perro" o "amigo" si el tema es técnico. 
      Incluso en nivel Básico, busca términos fundamentales del área.`;
      
      systemPrompt += `\n\nGUÍA DE NIVELES PARA "${topic}":
      - Básico: Términos fundamentales y esenciales (ej. 'tabla', 'columna', 'fila', 'registro', 'campo', 'dato', 'clave', 'índice', 'valor', 'nulo', 'base', 'esquema').
      - Intermedio: Conceptos operativos y funcionales (ej. 'consulta', 'relación', 'migración', 'respaldo', 'unión', 'agrupación', 'filtro', 'ordenamiento').
      - Avanzado: Conceptos complejos o teóricos (ej. 'normalización', 'transacción', 'concurrencia', 'sharding', 'replicación', 'procedimiento', 'disparador').`;
      
      systemPrompt += `\n\nIMPORTANTE: Varía la palabra en cada respuesta. No te limites a los ejemplos proporcionados. Explora todo el vocabulario técnico del nivel indicado.`;
    } else {
      systemPrompt += `\n\nGUÍA DE NIVELES GENERALES:
      - Básico: Palabras de uso diario, esenciales y simples.
      - Intermedio: Vocabulario más preciso, descriptivo y variado.
      - Avanzado: Palabras cultas, técnicas, literarias o poco comunes.`;
    }

    systemPrompt += `\n\nREGLAS CRÍTICAS:
    1. NO generes siempre la misma palabra (como "dato"). Busca variedad dentro del nivel.
    2. La palabra debe ser útil para practicar la construcción de oraciones.
    3. Responde solo en JSON con este formato: { "word": "", "type": "", "difficulty": "${level}", "definition": "" }.`;

    const response = await openai.chat.completions.create({
      model: model as string,
      messages: [
        {
          role: "system",
          content: systemPrompt
        }
      ],
      temperature: 1.0,
      response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No content from OpenAI");
    
    const wordResult = JSON.parse(content);
    res.json({ ...wordResult, _debug_prompt: systemPrompt });
  } catch (error: any) {
    console.error("Error fetching word:", error);
    // Fallback words based on level
    const fallbacks: Record<string, any> = {
      "Básico": { word: "Amigo", type: "Sustantivo", difficulty: "Básico", definition: "Persona con la que se tiene una relación de afecto y confianza." },
      "Intermedio": { word: "Efímero", type: "Adjetivo", difficulty: "Intermedio", definition: "Que dura muy poco tiempo o es pasajero." },
      "Avanzado": { word: "Inmarcesible", type: "Adjetivo", difficulty: "Avanzado", definition: "Que no se puede marchitar." }
    };
    res.json(fallbacks[level as string] || fallbacks["Intermedio"]);
  }
});

app.post("/api/evaluate", async (req, res) => {
  const { word, sentence, topic, subtopic, model = "gpt-4o-mini" } = req.body;
  const userApiKey = req.headers["x-openai-key"] as string;

  if (!word || !sentence) {
    return res.status(400).json({ error: "Word and sentence are required" });
  }

  try {
    const openai = getOpenAI(userApiKey);
    
    let systemPrompt = "Eres un experto lingüista. Evalúa la oración del usuario que debe usar la palabra proporcionada.";
    
    if (topic && subtopic) {
      systemPrompt += `\n\nCONTEXTO TEMÁTICO: La oración DEBE estar orientada al tema de "${topic}" y específicamente al subtema de "${subtopic}". 
      Si la oración no tiene relación con este contexto, baja la puntuación significativamente.`;
    }

    systemPrompt += `\n\nCRITERIOS DE PUNTUACIÓN (1-10):
    - 10: La oración es perfecta, natural, gramaticalmente impecable y contextualmente precisa. No requiere mejoras.
    - 8-9: La oración es correcta pero podría ser más fluida o sofisticada.
    - 6-7: Hay errores menores de gramática o el uso de la palabra es forzado.
    - <6: Errores graves o fuera de contexto.
    
    IMPORTANTE: Si proporcionas una 'improved' version que sea notablemente mejor que la del usuario, DEBES reflejar esa diferencia bajando puntos en el 'score'. Un 10 significa que NO hay versión mejorada necesaria.`;

    systemPrompt += "\n\nResponde en JSON con: { \"correct\": boolean, \"explanation\": \"\", \"improved\": \"\", \"score\": number }. La explicación debe ser breve, constructiva y justificar la puntuación basada en la calidad y el contexto.";

    const response = await openai.chat.completions.create({
      model: model as string,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Palabra: ${word}. Oración: "${sentence}"`
        }
      ],
      response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No content from OpenAI");
    res.json(JSON.parse(content));
  } catch (error: any) {
    console.error("Evaluation error:", error);
    res.status(500).json({ error: "Error al evaluar la oración. Verifica tu API Key de OpenAI." });
  }
});

// Vite middleware for development
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupVite();
