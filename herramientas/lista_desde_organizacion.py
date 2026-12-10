"""
Arma el contenido de la hoja LISTA de "Matrimonio - Confirmaciones" desde la hoja INVITADOS de
"Organizacion Matrimonio 3.0.xlsx".

Uso:
    python herramientas/lista_desde_organizacion.py <Organizacion Matrimonio 3.0.xlsx> <salida.tsv>

En INVITADOS:
- INVITACIÓN: las filas con el mismo código (J1, F7, P3...) comparten un solo link. Vacío = invitación propia.
- ADULTOS = 2 significa la persona + 1 acompañante. Si ACOMPAÑANTE (NOMBRE) tiene un nombre, el acompañante
  aparece con su nombre en la invitación; si está vacío, queda como acompañante sin nombre (+1).
  Para varios acompañantes con nombre se separan con "/" (ej. "Ana Pérez / Tomás Pérez").

La salida es un TSV con las columnas de LISTA (sin encabezado), listo para pegar desde A2. Después, en la
planilla: menú Matrimonio → Actualizar invitaciones desde LISTA (las invitaciones ya creadas conservan su link).
"""
import csv
import sys
import unicodedata
from collections import OrderedDict

import openpyxl

COLUMNAS_LISTA = ['NOMBRE COMPLETO', 'ACOMPAÑANTE', 'JUNTAR CON', 'SALUDO', 'LADO', 'GRUPO', 'RELACIÓN', 'NOTAS']


def normal(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return ' '.join(s.split())


def leer_invitados(ruta):
    ws = openpyxl.load_workbook(ruta, data_only=True)['INVITADOS']
    fila_enc = next(r for r in range(1, 20) if ws.cell(r, 1).value == 'N°')
    enc = {str(c.value).strip(): i for i, c in enumerate(ws[fila_enc]) if c.value}
    for falta in ['NOMBRE COMPLETO', 'LADO', 'ADULTOS', 'INVITACIÓN', 'ACOMPAÑANTE (NOMBRE)']:
        if falta not in enc:
            raise SystemExit(f'A INVITADOS le falta la columna "{falta}".')
    filas = []
    for row in ws.iter_rows(min_row=fila_enc + 1, values_only=True):
        nombre = str(row[enc['NOMBRE COMPLETO']] or '').strip()
        if not nombre:
            continue
        filas.append({
            'nombre': ' '.join(nombre.split()),
            'grupo': str(row[enc['GRUPO / FAMILIA']] or '').strip(),
            'lado': str(row[enc['LADO']] or '').strip(),
            'relacion': str(row[enc['RELACIÓN']] or '').strip(),
            'adultos': int(row[enc['ADULTOS']] or 1),
            'invitacion': str(row[enc['INVITACIÓN']] or '').strip().upper(),
            'acompanantes': [a.strip() for a in str(row[enc['ACOMPAÑANTE (NOMBRE)']] or '').split('/') if a.strip()],
        })
    return filas


def armar(filas):
    invitaciones = OrderedDict()
    for i, f in enumerate(filas):
        clave = f['invitacion'] or f'_FILA{i}'
        invitaciones.setdefault(clave, []).append(f)

    salida, avisos, vistos = [], [], {}
    cupos_total = 0
    for clave, miembros in invitaciones.items():
        codigo = '' if clave.startswith('_FILA') else clave
        personas = []  # (nombre, +1 sin nombre)
        for m in miembros:
            extra = max(0, m['adultos'] - 1)
            con_nombre = m['acompanantes'][:extra]
            if len(m['acompanantes']) > extra:
                avisos.append(f'{m["nombre"]}: tiene {len(m["acompanantes"])} acompañante(s) con nombre pero ADULTOS = {m["adultos"]}; '
                              f'se usaron solo {extra}. Suban ADULTOS si corresponde.')
            sin_nombre = extra - len(con_nombre)
            if sin_nombre > 1:
                avisos.append(f'{m["nombre"]}: {sin_nombre} acompañantes sin nombre; la invitación solo admite uno sin nombre por persona.')
            personas.append((m['nombre'], sin_nombre >= 1, m))
            personas.extend((a, False, m) for a in con_nombre)
        cupos_total += len(personas) + sum(1 for _, mas1, _ in personas if mas1)
        saludo = ''
        if len(personas) >= 3:
            # Si toda la invitación tiene el mismo GRUPO y sus palabras son apellidos de los invitados (apellido compuesto),
            # se usa ese grupo. Si no, "Familia" + el apellido que más se repite (empate: el primero que aparece).
            grupos = {m['grupo'] for m in miembros}
            palabras = {p.lower() for n, _, _ in personas for p in n.split()[1:]}
            grupo = grupos.pop() if len(grupos) == 1 else ''
            apellidos = [n.split()[-1] for n, _, _ in personas if len(n.split()) > 1]
            if grupo and all(p.lower() in palabras for p in grupo.split()):
                saludo = 'Familia ' + grupo
            elif apellidos:
                saludo = 'Familia ' + max(apellidos, key=lambda a: (apellidos.count(a), -apellidos.index(a)))
        for j, (nombre, mas1, m) in enumerate(personas):
            n = normal(nombre)
            if n in vistos:
                avisos.append(f'Nombre repetido: "{nombre}" (también en {vistos[n]}). En LISTA no puede repetirse.')
            vistos[n] = codigo or nombre
            salida.append([nombre, 'SI' if mas1 else 'NO', codigo, saludo if j == 0 else '',
                           m['lado'], m['grupo'], m['relacion'], ''])
    return salida, len(invitaciones), cupos_total, avisos


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    origen, destino = sys.argv[1], sys.argv[2]
    filas_lista, n_inv, cupos, avisos = armar(leer_invitados(origen))
    with open(destino, 'w', encoding='utf-8', newline='') as fh:
        csv.writer(fh, delimiter='\t', lineterminator='\n').writerows(filas_lista)
    print(f'{len(filas_lista)} personas en LISTA · {n_inv} invitaciones · {cupos} cupos -> {destino}')
    for a in avisos:
        print('AVISO:', a)
