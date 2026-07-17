const express = require("express");

const app = express();

const API_BASE =
  process.env.API_BASE ||
  "https://distant-informative-settle-expense.trycloudflare.com/telefono/";

const HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Consulta de número</title>
  <style>
    *{box-sizing:border-box}
    body{
      margin:0;min-height:100vh;display:grid;place-items:center;
      font-family:Arial,Helvetica,sans-serif;
      background:linear-gradient(160deg,#5d106f,#9c27b0);
      padding:20px;color:#222
    }
    .panel{
      width:min(430px,100%);background:#fff;border-radius:28px;
      padding:26px;box-shadow:0 24px 60px rgba(0,0,0,.28)
    }
    h1{margin:0 0 8px;text-align:center;color:#7b1f8d;font-size:28px}
    .sub{margin:0 0 22px;text-align:center;color:#707070}
    label{display:block;margin:12px 0 8px;font-weight:700}
    input{
      width:100%;height:56px;padding:0 17px;border:1px solid #d8d8d8;
      border-radius:18px;font-size:20px;outline:none
    }
    input:focus{border-color:#7b1f8d;box-shadow:0 0 0 4px rgba(123,31,141,.12)}
    button{
      width:100%;height:56px;margin-top:16px;border:0;border-radius:18px;
      background:#7b1f8d;color:#fff;font-size:18px;font-weight:800;cursor:pointer
    }
    button:disabled{opacity:.65}
    .resultado{
      display:none;margin-top:20px;padding:17px;border-radius:18px;
      background:#f7f1f8;border:1px solid #ead8ee
    }
    .resultado.show{display:block}
    .resultado.error{background:#fff0f0;border-color:#ffcaca}
    .estado{font-weight:800;color:#7b1f8d;margin-bottom:10px;font-size:17px}
    .resultado.error .estado{color:#b00020}
    pre{
      margin:0;white-space:pre-wrap;word-break:break-word;
      font-family:ui-monospace,Consolas,monospace;font-size:14px;line-height:1.5
    }
  </style>
</head>
<body>
  <main class="panel">
    <h1>Buscar número</h1>
    <p class="sub">Ingresa un número de 9 dígitos.</p>

    <label for="numero">Número</label>
    <input id="numero" type="tel" inputmode="numeric" maxlength="9"
           placeholder="999888777" autocomplete="off">

    <button id="buscar">BUSCAR</button>

    <section id="resultado" class="resultado" aria-live="polite">
      <div id="estado" class="estado"></div>
      <pre id="datos"></pre>
    </section>
  </main>

<script>
  const numero = document.getElementById("numero");
  const boton = document.getElementById("buscar");
  const caja = document.getElementById("resultado");
  const estado = document.getElementById("estado");
  const datos = document.getElementById("datos");

  numero.addEventListener("input", () => {
    numero.value = numero.value.replace(/\\D/g, "").slice(0, 9);
  });

  numero.addEventListener("keydown", e => {
    if (e.key === "Enter") buscar();
  });

  boton.addEventListener("click", buscar);

  async function buscar() {
    const valor = numero.value.trim();
    caja.className = "resultado show";
    datos.textContent = "";

    if (!/^\\d{9}$/.test(valor)) {
      caja.classList.add("error");
      estado.textContent = "Número inválido";
      datos.textContent = "Escribe exactamente 9 dígitos.";
      return;
    }

    boton.disabled = true;
    boton.textContent = "BUSCANDO...";
    caja.classList.remove("error");
    estado.textContent = "Consultando...";

    try {
      const respuesta = await fetch("/buscar?numero=" + encodeURIComponent(valor));
      const contenido = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(contenido.mensaje || contenido.error || "Error de consulta");
      }

      estado.textContent = "Resultado";
      datos.textContent = JSON.stringify(contenido, null, 2);
    } catch (error) {
      caja.classList.add("error");
      estado.textContent = "No se pudo consultar";
      datos.textContent = error.message;
    } finally {
      boton.disabled = false;
      boton.textContent = "BUSCAR";
    }
  }
</script>
</body>
</html>`;

app.get("/", (req, res) => {
  res.type("html").send(HTML);
});

app.get("/buscar", async (req, res) => {
  const numero = String(req.query.numero || "").replace(/\D/g, "");

  if (!/^\d{9}$/.test(numero)) {
    return res.status(400).json({
      status: "error",
      mensaje: "El número debe tener 9 dígitos"
    });
  }

  const apiKey = process.env.API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      status: "error",
      mensaje: "Falta configurar API_KEY en Vercel"
    });
  }

  try {
    const respuesta = await fetch(API_BASE + encodeURIComponent(numero), {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        "Accept": "application/json"
      }
    });

    const texto = await respuesta.text();
    let contenido;

    try {
      contenido = JSON.parse(texto);
    } catch {
      contenido = {
        respuesta: texto,
        codigo_http: respuesta.status
      };
    }

    return res.status(respuesta.status).json(contenido);
  } catch (error) {
    return res.status(502).json({
      status: "error",
      mensaje: "No se pudo conectar con la API externa"
    });
  }
});

module.exports = app;
