"""
Arma la planilla de confirmaciones (una fila por invitación/hogar) a partir de la hoja
INVITADOS de "Organizacion Matrimonio 2.0.xlsx".

Uso:
    python herramientas/armar_invitaciones.py <ruta Organizacion Matrimonio 2.0.xlsx> <salida.xlsx>

La agrupación por hogar está en grupos_invitados.json (por N° de fila de la hoja INVITADOS). Las filas
que no aparecen ahí quedan como invitación propia. Una fila con 2 adultos = la persona + 1 acompañante.
"""
import json
import secrets
import sys
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

# Criterio: cada invitación es para 1 o 2 personas. Una fila con 2 adultos ya es "persona + acompañante".
# Las filas de 1 cupo que comparten link (parejas, la única familia) y sus saludos manuales están en
# grupos_invitados.json, junto a este script. Ese archivo tiene nombres reales y NO se sube al repo.
GRUPOS_JSON = Path(__file__).with_name('grupos_invitados.json')


def cargar_grupos():
    if not GRUPOS_JSON.exists():
        print(f'Aviso: no existe {GRUPOS_JSON.name}; cada fila queda como invitación propia.')
        return [], {}
    data = json.loads(GRUPOS_JSON.read_text(encoding='utf-8'))
    grupos = [g['filas'] for g in data['grupos']]
    saludos = {tuple(g['filas']): g['saludo'] for g in data['grupos'] if g.get('saludo')}
    return grupos, saludos


GRUPOS, SALUDOS = cargar_grupos()

CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'  # sin 0/O, 1/I/L


def new_code(used):
    while True:
        code = ''.join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if code not in used:
            used.add(code)
            return code


def first_name(full):
    parts = full.split()
    if len(parts) > 2 and parts[0] in ('Maria', 'María', 'Juan', 'José'):
        return ' '.join(parts[:2])
    return parts[0]


def saludo_auto(personas, acompanantes):
    names = [first_name(p) for p in personas]
    if len(names) == 1:
        return names[0]
    return ', '.join(names[:-1]) + ' y ' + names[-1]


def read_guests(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb['INVITADOS']
    header_row = None
    for row in ws.iter_rows(min_row=1, max_row=15):
        if row[0].value == 'N°':
            header_row = row[0].row
            break
    headers = [c.value for c in ws[header_row]]
    idx = {h: i for i, h in enumerate(headers)}
    guests = {}
    for row in ws.iter_rows(min_row=header_row + 1, values_only=True):
        n = row[idx['N°']]
        if not isinstance(n, (int, float)) or not row[idx['NOMBRE COMPLETO']]:
            continue
        guests[int(n)] = {
            'n': int(n),
            'grupo': row[idx['GRUPO / FAMILIA']] or '',
            'nombre': str(row[idx['NOMBRE COMPLETO']]).strip(),
            'lado': row[idx['LADO']] or '',
            'relacion': row[idx['RELACIÓN']] or '',
            'tipo': row[idx['TIPO INVITACIÓN']] or 'CENA',
            'adultos': int(row[idx['ADULTOS']] or 1),
        }
    return guests


def build(guests):
    in_group = {n for g in GRUPOS for n in g}
    missing = sorted(in_group - set(guests))
    if missing:
        raise SystemExit(f'Filas de GRUPOS que no existen en INVITADOS: {missing}')

    units = []
    for n in sorted(guests):
        group = next((g for g in GRUPOS if n in g), None)
        if group and n != group[0]:
            continue
        units.append(group or [n])

    used = set()
    rows = []
    for unit in units:
        members = [guests[n] for n in unit]
        personas = [m['nombre'] for m in members]
        acompanantes = sum(max(0, m['adultos'] - 1) for m in members)
        cupos = len(personas) + acompanantes
        rows.append({
            'CODIGO': new_code(used),
            'SALUDO': SALUDOS.get(tuple(unit)) or saludo_auto(personas, acompanantes),
            'INVITADOS': ' / '.join(personas),
            'ACOMPAÑANTES': acompanantes,
            'CUPOS': cupos,
            'LADO': members[0]['lado'],
            'GRUPO': members[0]['grupo'],
            'RELACIÓN': members[0]['relacion'],
            'FILAS ORIGEN': ', '.join(str(n) for n in unit),
        })
    return rows


COLUMNS = [
    ('CODIGO', 10), ('SALUDO', 30), ('INVITADOS', 48), ('ACOMPAÑANTES', 14), ('CUPOS', 8),
    ('LADO', 9), ('GRUPO', 12), ('RELACIÓN', 11), ('TELÉFONO', 14), ('LINK', 46),
    ('MENSAJE', 40), ('WHATSAPP', 12), ('ENVIADA', 10), ('ESTADO', 14), ('ASISTEN', 9),
    ('NO ASISTEN', 11), ('ÚLTIMA RESPUESTA', 18), ('NOTAS', 30), ('FILAS ORIGEN', 13),
]
MAX_ROWS = 300


def col(name):
    return openpyxl.utils.get_column_letter([c for c, _ in COLUMNS].index(name) + 1)


def write(rows, out):
    wb = openpyxl.Workbook()
    head_fill = PatternFill('solid', fgColor='0D2B0F')
    head_font = Font(bold=True, color='FBF6E3')
    auto_fill = PatternFill('solid', fgColor='E8EEF3')

    # CONFIG
    cfg = wb.active
    cfg.title = 'CONFIG'
    config_rows = [
        ('LINK DE LA WEB', 'https://felipearriagadaaguilar.github.io/PagWebMatri/',
         'Dirección donde quedó publicada la web. Los links de cada invitación se arman con esto.'),
        ('FECHA LÍMITE CONFIRMACIÓN', '31 de enero', 'Se usa en el mensaje de WhatsApp.'),
        ('FIRMA', 'Jose y Feli', 'Cómo firman el mensaje.'),
    ]
    cfg.append(['DATO', 'VALOR', 'PARA QUÉ SIRVE'])
    for r in config_rows:
        cfg.append(list(r))
    for c in cfg[1]:
        c.fill, c.font = head_fill, head_font
    cfg.column_dimensions['A'].width = 30
    cfg.column_dimensions['B'].width = 50
    cfg.column_dimensions['C'].width = 80

    # INVITACIONES
    ws = wb.create_sheet('INVITACIONES', 0)
    ws.append([c for c, _ in COLUMNS])
    for i, (name, width) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=1, column=i)
        cell.fill, cell.font = head_fill, head_font
        cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = width
    ws.freeze_panes = 'C2'

    c_code, c_sal, c_cupos, c_link, c_msg, c_tel = (
        col('CODIGO'), col('SALUDO'), col('CUPOS'), col('LINK'), col('MENSAJE'), col('TELÉFONO'))
    for r in range(2, MAX_ROWS + 2):
        data = rows[r - 2] if r - 2 < len(rows) else None
        if data:
            for name in ['CODIGO', 'SALUDO', 'INVITADOS', 'ACOMPAÑANTES', 'CUPOS', 'LADO',
                         'GRUPO', 'RELACIÓN', 'FILAS ORIGEN']:
                ws[f'{col(name)}{r}'] = data[name]
            ws[f'{col("ENVIADA")}{r}'] = 'NO'
            ws[f'{col("ESTADO")}{r}'] = 'SIN RESPUESTA'
            ws[f'{col("ASISTEN")}{r}'] = 0
            ws[f'{col("NO ASISTEN")}{r}'] = 0
        ws[f'{c_link}{r}'] = f'=IF({c_code}{r}="","",CONFIG!$B$2&"?i="&{c_code}{r})'
        singular = (f'"¡Hola "&{c_sal}{r}&"! 💍 Estamos felices de contarte que nos casamos y nos encantaría que nos acompañes el sábado 6 de marzo de 2027 en Catamapu, Talagante. '
                    f'En este link está tu invitación personal con todos los detalles. Por favor confirma tu asistencia ahí antes del "&CONFIG!$B$3&" 🙌🏼 "&{c_link}{r}&"  Con cariño, "&CONFIG!$B$4')
        plural = (f'"¡Hola "&{c_sal}{r}&"! 💍 Estamos felices de contarles que nos casamos y nos encantaría que nos acompañen el sábado 6 de marzo de 2027 en Catamapu, Talagante. '
                  f'En este link está su invitación personal con todos los detalles. Por favor confirmen su asistencia ahí antes del "&CONFIG!$B$3&" 🙌🏼 "&{c_link}{r}&"  Con cariño, "&CONFIG!$B$4')
        # "Ustedes" solo si INVITADOS nombra a más de una persona (separadas por "/").
        c_inv = col('INVITADOS')
        ws[f'{c_msg}{r}'] = f'=IF({c_code}{r}="","",IF(ISNUMBER(SEARCH("/",{c_inv}{r})),{plural},{singular}))'
        ws[f'{col("WHATSAPP")}{r}'] = (
            f'=IF({c_code}{r}="","",HYPERLINK("https://wa.me/"&SUBSTITUTE(SUBSTITUTE({c_tel}{r},"+","")," ","")&"?text="&ENCODEURL({c_msg}{r}),"Enviar ↗"))')
        for name in ['LINK', 'MENSAJE', 'WHATSAPP', 'ESTADO', 'ASISTEN', 'NO ASISTEN', 'ÚLTIMA RESPUESTA']:
            ws[f'{col(name)}{r}'].fill = auto_fill

    dv = DataValidation(type='list', formula1='"NO,SI"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(f'{col("ENVIADA")}2:{col("ENVIADA")}{MAX_ROWS + 1}')

    # RESPUESTAS
    rs = wb.create_sheet('RESPUESTAS', 1)
    rs_cols = [('FECHA', 18), ('CODIGO', 10), ('SALUDO', 28), ('PERSONA', 30), ('ASISTE', 9),
               ('TIPO', 13), ('DIETA / ALERGIAS', 34), ('MENSAJE PARA LOS NOVIOS', 50), ('VIGENTE', 9)]
    rs.append([c for c, _ in rs_cols])
    for i, (name, width) in enumerate(rs_cols, start=1):
        cell = rs.cell(row=1, column=i)
        cell.fill, cell.font = head_fill, head_font
        rs.column_dimensions[openpyxl.utils.get_column_letter(i)].width = width
    rs.freeze_panes = 'A2'

    # RESUMEN
    sm = wb.create_sheet('RESUMEN', 2)
    rr = "RESPUESTAS"
    resumen = [
        ('INVITACIONES', f'=COUNTA(INVITACIONES!A2:A{MAX_ROWS + 1})'),
        ('CUPOS INVITADOS', f'=SUM(INVITACIONES!{c_cupos}2:{c_cupos}{MAX_ROWS + 1})'),
        ('INVITACIONES ENVIADAS', f'=COUNTIF(INVITACIONES!{col("ENVIADA")}2:{col("ENVIADA")}{MAX_ROWS + 1},"SI")'),
        ('INVITACIONES RESPONDIDAS', f'=COUNTIF(INVITACIONES!{col("ESTADO")}2:{col("ESTADO")}{MAX_ROWS + 1},"RESPONDIÓ")'),
        ('PERSONAS QUE ASISTEN', f'=COUNTIFS({rr}!E:E,"SI",{rr}!I:I,"SI")'),
        ('PERSONAS QUE NO ASISTEN', f'=COUNTIFS({rr}!E:E,"NO",{rr}!I:I,"SI")'),
        ('CUPOS SIN RESPUESTA', '=B3-B6-B7'),
        ('ASISTEN · LADO JOSE', f'=SUMIFS(INVITACIONES!{col("ASISTEN")}2:{col("ASISTEN")}{MAX_ROWS + 1},INVITACIONES!{col("LADO")}2:{col("LADO")}{MAX_ROWS + 1},"JOSE")'),
        ('ASISTEN · LADO FELIPE', f'=SUMIFS(INVITACIONES!{col("ASISTEN")}2:{col("ASISTEN")}{MAX_ROWS + 1},INVITACIONES!{col("LADO")}2:{col("LADO")}{MAX_ROWS + 1},"FELIPE")'),
        ('ASISTEN · LADO PRI', f'=SUMIFS(INVITACIONES!{col("ASISTEN")}2:{col("ASISTEN")}{MAX_ROWS + 1},INVITACIONES!{col("LADO")}2:{col("LADO")}{MAX_ROWS + 1},"PRI")'),
    ]
    sm.append(['INDICADOR', 'VALOR'])
    for r in resumen:
        sm.append(list(r))
    for c in sm[1]:
        c.fill, c.font = head_fill, head_font
    sm.column_dimensions['A'].width = 30
    sm.column_dimensions['B'].width = 12

    # LEEME
    lm = wb.create_sheet('LEEME')
    for line in [
        'CÓMO SE USA',
        '1. INVITACIONES: una fila = un link. Revisen SALUDO e INVITADOS antes de enviar (la agrupación por hogar es una propuesta).',
        '2. Para separar o juntar personas: editen la columna INVITADOS (nombres separados por " / ") y ACOMPAÑANTES (cuántos sin nombre).',
        '3. Para agregar una invitación nueva: escriban SALUDO, INVITADOS, ACOMPAÑANTES y CUPOS en la primera fila vacía, y en el menú "Matrimonio" elijan "Crear códigos faltantes".',
        '4. Para enviar: (opcional) escriban el TELÉFONO con código país (56912345678), hagan clic en "Enviar ↗" de WHATSAPP y cambien ENVIADA a SI.',
        '5. Las respuestas llegan solas a RESPUESTAS. Si alguien responde de nuevo, la anterior queda con VIGENTE = NO.',
        '6. ESTADO, ASISTEN, NO ASISTEN y ÚLTIMA RESPUESTA se actualizan solos (celdas celestes: no escribir).',
        '7. Nunca cambien un CODIGO de una invitación ya enviada: el link dejaría de funcionar.',
    ]:
        lm.append([line])
    lm['A1'].font = Font(bold=True, size=14)
    lm.column_dimensions['A'].width = 140

    wb.save(out)


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    rows = build(read_guests(src))
    write(rows, out)
    print(f'{len(rows)} invitaciones · {sum(r["CUPOS"] for r in rows)} cupos -> {out}')
