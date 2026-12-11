// ===== configuracion.js: pantalla de Configuración (solo dueño): dinero en cuenta y en efectivo =====

// Convierte lo escrito en pesos enteros. Vacío = 0. Devuelve null si no es un número válido
function pesosDeTexto(texto) {
  const limpio = texto.replace(/[\s$,]/g, "");
  if (limpio === "") return 0;
  const n = Number(limpio);
  if (!Number.isFinite(n) || n < 0) return null;
  return redondear(n);
}

async function abrirConfiguracion() {
  aviso("msg-config", "");
  // Mientras no se carguen las cifras guardadas no se puede guardar (así no se borran por error)
  $("btn-guardar-dinero").disabled = true;
  for (const id of ["dinero-cuenta", "dinero-efectivo", "pasar-monto"]) $(id).value = "";
  ponerDestinoPasar(null);
  $("invertido-nota").textContent = "";
  irA("configuracion");

  const [guardado, desde] = await Promise.all([leerDinero(), leerDesde()]);
  if (!guardado) {
    aviso("msg-config", "No se pudo cargar el dinero. Revisa tu internet e intenta otra vez.", "error");
    return;
  }
  $("dinero-cuenta").value = guardado.cuenta;
  $("dinero-efectivo").value = guardado.efectivo;
  $("invertido-nota").textContent = desde
    ? "El dinero invertido se calcula solo: suma lo que costaron las recompras pagadas desde el " +
      new Date(desde).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) + "."
    : "El dinero invertido se calcula solo, con las recompras pagadas.";
  $("btn-guardar-dinero").disabled = false;
}

$("ir-configuracion").addEventListener("click", abrirConfiguracion);

$("form-dinero").addEventListener("submit", async (e) => {
  e.preventDefault();
  const cuenta = pesosDeTexto($("dinero-cuenta").value);
  const efectivo = pesosDeTexto($("dinero-efectivo").value);
  if (cuenta === null || efectivo === null) {
    aviso("msg-config", "Escribe solo números, sin letras ni signos.", "error");
    return;
  }

  const boton = $("btn-guardar-dinero");
  boton.disabled = true;
  const { error } = await db
    .from("ajustes")
    .upsert({ id: 1, dinero_cuenta: cuenta, dinero_efectivo: efectivo });
  boton.disabled = false;

  if (error) {
    aviso("msg-config", "No se pudo guardar el dinero. Intenta otra vez.", "error");
    return;
  }
  $("dinero-cuenta").value = cuenta;
  $("dinero-efectivo").value = efectivo;
  aviso("msg-config", "Dinero guardado ✓", "ok");
  cargarResumenes(); // el resumen del Historial ya queda al día
});

// ---------- Ajuste entre cuenta y efectivo ----------
let destinoPasar = null; // "cuenta" (sale de efectivo) o "efectivo" (sale de cuenta); null = sin elegir

function ponerDestinoPasar(valor) {
  destinoPasar = valor;
  $("pasar-a-cuenta").classList.toggle("secundario", valor !== "cuenta");
  $("pasar-a-efectivo").classList.toggle("secundario", valor !== "efectivo");
  $("pasar-a-cuenta").setAttribute("aria-pressed", String(valor === "cuenta"));
  $("pasar-a-efectivo").setAttribute("aria-pressed", String(valor === "efectivo"));
}

$("pasar-a-cuenta").addEventListener("click", () => ponerDestinoPasar("cuenta"));
$("pasar-a-efectivo").addEventListener("click", () => ponerDestinoPasar("efectivo"));

$("form-pasar").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (destinoPasar === null) {
    aviso("msg-config", "Elige si quieres pasar a cuenta o pasar a efectivo.", "error");
    window.scrollTo(0, 0);
    return;
  }
  const monto = pesosDeTexto($("pasar-monto").value);
  if (monto === null || monto <= 0) {
    aviso("msg-config", "Escribe una cantidad mayor a cero, solo con números.", "error");
    window.scrollTo(0, 0);
    return;
  }

  const boton = $("btn-pasar");
  boton.disabled = true;
  // Esta función de Supabase resta de una caja y suma a la otra en un solo paso, y no deja pasar de más.
  const { error } = await db.rpc("pasar_dinero", { p_destino: destinoPasar, p_monto: monto });
  boton.disabled = false;

  if (error) {
    const falta = error.message && error.message.includes("No hay suficiente dinero");
    aviso(
      "msg-config",
      falta
        ? "No hay suficiente dinero en " + (destinoPasar === "cuenta" ? "efectivo" : "cuenta") + " para pasar " + dinero.format(monto) + "."
        : "No se pudo hacer el ajuste. Intenta otra vez.",
      "error"
    );
    window.scrollTo(0, 0);
    return;
  }

  const ahora = await leerDinero();
  if (ahora) {
    $("dinero-cuenta").value = ahora.cuenta;
    $("dinero-efectivo").value = ahora.efectivo;
  }
  $("pasar-monto").value = "";
  ponerDestinoPasar(null);
  aviso(
    "msg-config",
    "Ajuste hecho ✓" + (ahora ? " En cuenta hay " + dinero.format(ahora.cuenta) + " y en efectivo " + dinero.format(ahora.efectivo) + "." : ""),
    "ok"
  );
  window.scrollTo(0, 0);
  cargarResumenes();
});
