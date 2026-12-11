// ===== historial.js: historial de ventas y abonos por día (los resúmenes están en resumen.js) =====

// Fecha de hoy como texto AAAA-MM-DD (en la hora de tu celular)
function hoyTexto() {
  const f = new Date();
  const mes = String(f.getMonth() + 1).padStart(2, "0");
  const dia = String(f.getDate()).padStart(2, "0");
  return f.getFullYear() + "-" + mes + "-" + dia;
}

// Del día elegido: desde las 00:00 hasta las 00:00 del día siguiente
function limitesDelDia(texto) {
  const [anio, mes, dia] = texto.split("-").map(Number);
  const inicio = new Date(anio, mes - 1, dia, 0, 0, 0);
  const fin = new Date(anio, mes - 1, dia + 1, 0, 0, 0);
  return { inicio: inicio.toISOString(), fin: fin.toISOString() };
}

function horaDe(texto) {
  return new Date(texto).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}

async function cargarHistorial() {
  const dia = $("fecha-historial").value || hoyTexto();
  const { inicio, fin } = limitesDelDia(dia);
  aviso("msg-historial", "Cargando…");

  // Ventas y abonos del día (todos los usuarios ven el historial completo)
  const consultaVentas = db
    .from("ventas")
    .select("id, created_at, total, a_credito, es_saldo_anterior, usuario_email, clientes(nombre), venta_items(nombre, precio, cantidad)")
    .gte("created_at", inicio)
    .lt("created_at", fin)
    .order("created_at", { ascending: false });

  const consultaAbonos = db
    .from("abonos")
    .select("id, created_at, monto, medio, clientes(nombre)")
    .gte("created_at", inicio)
    .lt("created_at", fin)
    .order("created_at", { ascending: false });

  // La última venta de quien no es dueño: es la única que puede eliminar
  const consultaUltima = esDueno
    ? Promise.resolve({ data: [], error: null })
    : db
        .from("ventas")
        .select("id")
        .eq("usuario_email", correoActual)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(1);

  const [ventasRes, abonosRes, ultimaRes] = await Promise.all([consultaVentas, consultaAbonos, consultaUltima]);

  if (ventasRes.error || abonosRes.error || ultimaRes.error) {
    aviso("msg-historial", "No se pudo cargar el historial. Revisa tu internet e intenta otra vez.", "error");
    return;
  }

  const ultimaId = ultimaRes.data && ultimaRes.data[0] ? ultimaRes.data[0].id : null;

  aviso("msg-historial", "");
  pintarHistorial(ventasRes.data, abonosRes.data, ultimaId);
  cargarResumenes(dia);
}

function pintarHistorial(ventas, abonos, ultimaId) {
  // ----- Resumen del día -----
  let total = 0;
  let contado = 0;
  let credito = 0;
  let numVentas = 0;
  for (const v of ventas) {
    if (v.es_saldo_anterior) continue; // un saldo anterior no cuenta como venta
    numVentas += 1;
    total += Number(v.total);
    if (v.a_credito) credito += Number(v.total);
    else contado += Number(v.total);
  }
  const abonosTotal = abonos.reduce((suma, a) => suma + Number(a.monto), 0);

  $("res-num").textContent = numVentas;
  $("res-total").textContent = dinero.format(redondear(total));
  $("res-contado").textContent = dinero.format(redondear(contado));
  $("res-credito").textContent = dinero.format(redondear(credito));
  $("res-abonos").textContent = dinero.format(redondear(abonosTotal));
  $("res-recibido").textContent = dinero.format(redondear(contado + abonosTotal));

  // ----- Lista de ventas -----
  const listaVentas = $("lista-ventas-dia");
  listaVentas.replaceChildren();

  if (ventas.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "vacio";
    vacio.textContent = "No hubo ventas este día.";
    listaVentas.appendChild(vacio);
  }

  for (const v of ventas) {
    const li = document.createElement("li");
    li.className = "item";

    const fila = document.createElement("div");
    fila.className = "fila-item";

    const izquierda = document.createElement("div");
    const titulo = document.createElement("div");
    titulo.className = "nombre";
    titulo.textContent = horaDe(v.created_at);
    const tipo = document.createElement("div");
    tipo.className = v.a_credito ? "detalle etiqueta-credito" : "detalle";
    if (v.es_saldo_anterior) {
      tipo.textContent = "Saldo anterior" + (v.clientes ? " · " + v.clientes.nombre : "") + " (no cuenta como venta)";
    } else {
      tipo.textContent = v.a_credito
        ? "A crédito" + (v.clientes ? " · " + v.clientes.nombre : "")
        : "Contado";
    }
    izquierda.append(titulo, tipo);
    if (v.usuario_email) {
      const quien = document.createElement("div");
      quien.className = "detalle";
      quien.textContent = "Vendió: " + v.usuario_email;
      izquierda.appendChild(quien);
    }

    const monto = document.createElement("div");
    monto.className = "precio";
    monto.textContent = dinero.format(v.total);

    fila.append(izquierda, monto);
    li.appendChild(fila);

    for (const it of v.venta_items) {
      const linea = document.createElement("div");
      linea.className = "linea";
      linea.textContent = it.cantidad + " × " + it.nombre + " (" + dinero.format(it.precio) + ")";
      li.appendChild(linea);
    }

    // El dueño puede eliminar cualquier venta; los demás, solo su última venta
    if (esDueno || v.id === ultimaId) {
      const eliminarVentaBtn = document.createElement("button");
      eliminarVentaBtn.type = "button";
      eliminarVentaBtn.className = "peligro btn-mov";
      eliminarVentaBtn.textContent = esDueno ? "Eliminar venta" : "Eliminar mi última venta";
      eliminarVentaBtn.addEventListener("click", () => eliminarVenta(v));
      li.appendChild(eliminarVentaBtn);
    }

    listaVentas.appendChild(li);
  }

  // ----- Lista de abonos -----
  const listaAbonos = $("lista-abonos-dia");
  listaAbonos.replaceChildren();

  if (abonos.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "vacio";
    vacio.textContent = "No hubo abonos este día.";
    listaAbonos.appendChild(vacio);
  }

  for (const a of abonos) {
    const li = document.createElement("li");
    li.className = "item";

    const fila = document.createElement("div");
    fila.className = "fila-item";

    const izquierda = document.createElement("div");
    const nombre = document.createElement("div");
    nombre.className = "nombre";
    nombre.textContent = a.clientes ? a.clientes.nombre : "Cliente";
    const detalle = document.createElement("div");
    detalle.className = "detalle";
    detalle.textContent = horaDe(a.created_at) +
      (esDueno ? (a.medio === "efectivo" ? " · Efectivo" : a.medio === "cuenta" ? " · Cuenta" : " · Sin medio guardado") : "");
    izquierda.append(nombre, detalle);

    const monto = document.createElement("div");
    monto.className = "precio";
    monto.textContent = dinero.format(a.monto);

    fila.append(izquierda, monto);
    li.appendChild(fila);

    // Solo el dueño puede cambiar el medio y eliminar abonos
    if (esDueno) {
      const filaMedio = document.createElement("div");
      filaMedio.className = "fila";
      for (const [valor, texto] of [["efectivo", "Efectivo"], ["cuenta", "Cuenta"]]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn-mov";
        b.classList.toggle("secundario", a.medio !== valor);
        b.setAttribute("aria-pressed", String(a.medio === valor));
        b.textContent = texto;
        b.addEventListener("click", () => cambiarMedioAbono(a, valor));
        filaMedio.appendChild(b);
      }
      li.appendChild(filaMedio);

      const eliminarAbonoBtn = document.createElement("button");
      eliminarAbonoBtn.type = "button";
      eliminarAbonoBtn.className = "peligro btn-mov";
      eliminarAbonoBtn.textContent = "Eliminar abono";
      eliminarAbonoBtn.addEventListener("click", () => eliminarAbono(a));
      li.appendChild(eliminarAbonoBtn);
    }

    listaAbonos.appendChild(li);
  }
}

// ---------- Cambiar si un abono fue en efectivo o a cuenta ----------
async function cambiarMedioAbono(a, nuevo) {
  if (a.medio === nuevo) return;
  const caja = nuevo === "cuenta" ? "cuenta" : "efectivo";
  const pregunta = a.medio
    ? "¿Cambiar este abono de " + dinero.format(a.monto) + " a " + caja + "? Se pasará ese dinero de una caja a la otra."
    : "¿Anotar este abono de " + dinero.format(a.monto) + " como " + caja + "? Solo se anota: no se mueve dinero.";
  if (!window.confirm(pregunta)) return;

  const { error } = await db.rpc("cambiar_medio_abono", { p_abono_id: a.id, p_medio: nuevo });
  if (error) {
    aviso("msg-historial", "No se pudo cambiar el abono. Intenta otra vez.", "error");
    window.scrollTo(0, 0);
    return;
  }

  await cargarHistorial();
  aviso("msg-historial", "Abono actualizado ✓", "ok");
  window.scrollTo(0, 0);
}

// ---------- Eliminar una venta o un abono equivocado ----------
async function eliminarVenta(v) {
  let pregunta;
  if (v.es_saldo_anterior) {
    pregunta = "¿Eliminar el saldo anterior de " + dinero.format(v.total) +
      (v.clientes ? " de " + v.clientes.nombre : "") + "? Se quitará de lo que debe.";
  } else {
    const cuenta = v.a_credito && v.clientes
      ? " También se quitará de la cuenta de " + v.clientes.nombre + "."
      : "";
    pregunta = "¿Eliminar la venta de " + dinero.format(v.total) + " de las " + horaDe(v.created_at) +
      "? Los productos regresan al inventario." + cuenta;
  }
  if (!window.confirm(pregunta)) return;

  // Esta función de Supabase regresa los productos al inventario y borra la venta en un solo paso.
  const { error } = await db.rpc("eliminar_venta", { p_venta_id: v.id });
  if (error) {
    aviso("msg-historial", "No se pudo eliminar la venta. Intenta otra vez.", "error");
    window.scrollTo(0, 0);
    return;
  }

  await Promise.all([cargarHistorial(), cargarProductos(), cargarClientes()]);
  aviso("msg-historial", "Venta eliminada ✓ El inventario y las cuentas ya se actualizaron.", "ok");
  window.scrollTo(0, 0);
}

async function eliminarAbono(a) {
  const quien = a.clientes ? " de " + a.clientes.nombre : "";
  const pregunta = "¿Eliminar el abono de " + dinero.format(a.monto) + quien + " de las " + horaDe(a.created_at) +
    "? Volverá a sumarse a lo que debe." +
    (a.medio === "efectivo" ? " También se restará del dinero en efectivo." : a.medio === "cuenta" ? " También se restará del dinero en cuenta." : "");
  if (!window.confirm(pregunta)) return;

  const { error } = await db.rpc("eliminar_abono", { p_abono_id: a.id });
  if (error) {
    aviso("msg-historial", "No se pudo eliminar el abono. Intenta otra vez.", "error");
    window.scrollTo(0, 0);
    return;
  }

  await Promise.all([cargarHistorial(), cargarClientes()]);
  aviso("msg-historial", "Abono eliminado ✓ La cuenta del cliente ya se actualizó.", "ok");
  window.scrollTo(0, 0);
}

// ---------- Reiniciar el historial (solo el dueño, con doble confirmación) ----------
async function reiniciarHistorial(conservarDeudas) {
  const que = conservarDeudas
    ? "Se borrarán todas las ventas y abonos del historial, menos lo que los clientes todavía deben. El inventario no cambia."
    : "Se borrarán todas las ventas y abonos del historial Y TAMBIÉN lo que los clientes deben. El inventario no cambia.";

  // Primera confirmación
  if (!window.confirm(que + "\n\nEsto no se puede deshacer. ¿Quieres continuar?")) return;

  // Segunda confirmación: hay que escribir la palabra
  const palabra = window.prompt("Segunda confirmación: escribe BORRAR (en mayúsculas) para continuar.");
  if (palabra === null) return;
  if (palabra.trim() !== "BORRAR") {
    aviso("msg-config", "No se borró nada: la palabra no coincidía.", "error");
    window.scrollTo(0, 0);
    return;
  }

  const { error } = await db.rpc("reiniciar_historial", { p_conservar_deudas: conservarDeudas });
  if (error) {
    aviso("msg-config", "No se pudo reiniciar el historial. Intenta otra vez.", "error");
    window.scrollTo(0, 0);
    return;
  }

  // Se vuelve al Historial para ver el resultado
  irA("historial");
  await Promise.all([cargarHistorial(), cargarClientes()]);
  aviso("msg-historial", "Historial reiniciado ✓", "ok");
  window.scrollTo(0, 0);
}

$("reiniciar-conservar").addEventListener("click", () => reiniciarHistorial(true));
$("reiniciar-todo").addEventListener("click", () => reiniciarHistorial(false));

// ---------- Botones y fecha ----------
$("fecha-historial").value = hoyTexto();
$("fecha-historial").addEventListener("change", cargarHistorial);

$("ir-historial").addEventListener("click", () => {
  $("fecha-historial").value = hoyTexto();
  irA("historial");
  cargarHistorial();
});
