# Generate MachineConfig2.xlsx in docs/ for the 17 red-highlighted IPs matching MachineConfigs.csv format
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$outXlsx = "d:\EnterpriseProjectFrontend\enterprise-project-frontend\src\backend\EnterpriseProject\src\main\java\com\example\EnterpriseProject\docs\MachineConfig2.xlsx"
$nowStr = "2026-12-03 13:58:00.000"

$headers = @(
    "id",
    "customer",
    "factory",
    "floor",
    "product_name",
    "product_type",
    "line_name",
    "group_name",
    "step",
    "machine_name",
    "station_ip",
    "host_name",
    "description",
    "is_active",
    "is_auto_line",
    "is_sfc_pre_check",
    "is_sfc_station",
    "send_sfc_on_pass_only",
    "allow_fail_pass_through",
    "create_date",
    "update_date"
)

$colWidths = @(8, 12, 10, 8, 16, 20, 12, 24, 8, 15, 18, 34, 56, 12, 14, 18, 16, 22, 24, 24, 24)

# 17 red-highlighted IPs from the 2 uploaded layout images, formatted identically to MachineConfigs.csv
$redStations = @(
    @{ id = 1;  pt = "SWB PCBA";        gn = "PRESS_FIT_CAGE_B"; step = 0; mn = "ST05";   ip = "192.168.40.8";   cfg = "0" },
    @{ id = 2;  pt = "SWB PCBA";        gn = "AOI2";             step = 0; mn = "ST06";   ip = "192.168.40.9";   cfg = "0" },
    @{ id = 3;  pt = "SWB PCBA_1";      gn = "PRESS_FIT_CAGE_T"; step = 0; mn = "ST10";   ip = "192.168.40.13";  cfg = "0" },
    @{ id = 4;  pt = "SWB PCBA_1";      gn = "AOI3";             step = 0; mn = "ST12";   ip = "192.168.40.15";  cfg = "0" },
    @{ id = 5;  pt = "SWB SA";          gn = "AOI2";             step = 0; mn = "ST07";   ip = "192.168.40.25";  cfg = "0" },
    @{ id = 6;  pt = "SWB SA_1";        gn = "ASSY_SWB_WCK_T";   step = 0; mn = "ST08";   ip = "192.168.40.26";  cfg = "0" },
    @{ id = 7;  pt = "OSFP BOARD";      gn = "AOI2";             step = 0; mn = "ST08";   ip = "192.168.40.48";  cfg = "0" },
    @{ id = 8;  pt = "OSFP BOARD_1";    gn = "ASSY1";            step = 0; mn = "STEP10"; ip = "192.168.40.49";  cfg = "0" },
    @{ id = 9;  pt = "OSFP BOARD_1";    gn = "PRESS_FIT_CAGE_T"; step = 0; mn = "STEP13"; ip = "192.168.40.52";  cfg = "0" },
    @{ id = 10; pt = "OSFP AND IO SA_1";gn = "ASSY_OSFP_WCK_T";  step = 0; mn = "STEP07"; ip = "192.168.40.71";  cfg = "0" },
    @{ id = 11; pt = "OSFP AND IO SA_1";gn = "ASSY_OSFP_WCK_T";  step = 0; mn = "STEP08"; ip = "192.168.40.72";  cfg = "0" },
    @{ id = 12; pt = "OSFP AND IO SA_1";gn = "ASSY_OSFP_WCK_T";  step = 0; mn = "STEP09"; ip = "192.168.40.73";  cfg = "0" },
    @{ id = 13; pt = "OSFP AND IO SA_1";gn = "ASSY_OSFP_WCK_T";  step = 0; mn = "STEP10"; ip = "192.168.40.75";  cfg = "0" },
    @{ id = 14; pt = "OSFP AND IO SA_2";gn = "ASSY_OSFP_WCK_T";  step = 0; mn = "STEP10"; ip = "192.168.40.76";  cfg = "0" },
    @{ id = 15; pt = "FRONT SECTION";   gn = "ASSY_HARNESS";     step = 0; mn = "ST00";   ip = "192.168.40.81";  cfg = ""  },
    @{ id = 16; pt = "FRONT SECTION";   gn = "ASSY_FPCB";        step = 1; mn = "ST01";   ip = "192.168.40.82";  cfg = ""  },
    @{ id = 17; pt = "MGMT SA";         gn = "MANUAL";           step = 1; mn = "ST01";   ip = "192.168.40.101"; cfg = ""  }
)

function Escape-Xml($s) {
    if ($null -eq $s) { return "" }
    return [System.Security.SecurityElement]::Escape($s.ToString())
}

function Get-ColLetter($idx) {
    $letter = ""
    while ($idx -gt 0) {
        $mod = ($idx - 1) % 26
        $letter = [char](65 + $mod) + $letter
        $idx = [math]::Floor(($idx - $mod) / 26)
    }
    return $letter
}

$sheetSb = [System.Text.StringBuilder]::new()
[void]$sheetSb.AppendLine('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')
[void]$sheetSb.AppendLine('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">')
[void]$sheetSb.AppendLine('  <sheetViews>')
[void]$sheetSb.AppendLine('    <sheetView tabSelected="1" workbookViewId="0">')
[void]$sheetSb.AppendLine('      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>')
[void]$sheetSb.AppendLine('    </sheetView>')
[void]$sheetSb.AppendLine('  </sheetViews>')
[void]$sheetSb.AppendLine('  <sheetFormatPr defaultRowHeight="20"/>')
[void]$sheetSb.AppendLine('  <cols>')
for ($c = 0; $c -lt $colWidths.Count; $c++) {
    $colNum = $c + 1
    $w = $colWidths[$c]
    [void]$sheetSb.AppendLine("    <col min=`"$colNum`" max=`"$colNum`" width=`"$w`" customWidth=`"1`"/>")
}
[void]$sheetSb.AppendLine('  </cols>')
[void]$sheetSb.AppendLine('  <sheetData>')

# Header row
[void]$sheetSb.AppendLine('    <row r="1" ht="24" customHeight="1">')
for ($c = 0; $c -lt $headers.Count; $c++) {
    $ref = (Get-ColLetter ($c + 1)) + "1"
    $hName = Escape-Xml $headers[$c]
    $styleIdx = if ($c -ge 13 -and $c -le 18) { 2 } else { 1 }
    [void]$sheetSb.AppendLine("      <c r=`"$ref`" t=`"inlineStr`" s=`"$styleIdx`"><is><t>$hName</t></is></c>")
}
[void]$sheetSb.AppendLine('    </row>')

# Data rows
$rowIdx = 2
foreach ($st in $redStations) {
    $pn = "SALAMANDRA"
    $ln = "LINE_1"
    $hostName = "$pn-$($st.pt)-$($st.mn)"
    $desc = "$($st.mn) - $($st.gn) ($pn/$($st.pt) Step $($st.step))"
    $cVal = $st.cfg

    $vals = @(
        $st.id,          # id
        "NVIDIA",        # customer
        "F07",           # factory
        "1F",            # floor
        $pn,             # product_name
        $st.pt,          # product_type
        $ln,             # line_name
        $st.gn,          # group_name
        $st.step,        # step
        $st.mn,          # machine_name
        $st.ip,          # station_ip
        $hostName,       # host_name
        $desc,           # description
        "",              # is_active
        $cVal,           # is_auto_line
        $cVal,           # is_sfc_pre_check
        $cVal,           # is_sfc_station
        $cVal,           # send_sfc_on_pass_only
        $cVal,           # allow_fail_pass_through
        $nowStr,         # create_date
        $nowStr          # update_date
    )

    [void]$sheetSb.AppendLine("    <row r=`"$rowIdx`">")
    for ($c = 0; $c -lt $vals.Count; $c++) {
        $ref = (Get-ColLetter ($c + 1)) + $rowIdx
        $val = $vals[$c]
        if ($val -eq "" -or $null -eq $val) {
            [void]$sheetSb.AppendLine("      <c r=`"$ref`" s=`"3`"/>")
        } elseif (($c -eq 0 -or $c -eq 8 -or ($c -ge 14 -and $c -le 18)) -and ($val -match '^\d+$')) {
            [void]$sheetSb.AppendLine("      <c r=`"$ref`" s=`"3`"><v>$val</v></c>")
        } else {
            $esc = Escape-Xml $val
            [void]$sheetSb.AppendLine("      <c r=`"$ref`" t=`"inlineStr`" s=`"3`"><is><t>$esc</t></is></c>")
        }
    }
    [void]$sheetSb.AppendLine('    </row>')
    $rowIdx++
}

$lastRow = $rowIdx - 1
[void]$sheetSb.AppendLine('  </sheetData>')
[void]$sheetSb.AppendLine("  <autoFilter ref=`"A1:U$lastRow`"/>")
[void]$sheetSb.AppendLine('</worksheet>')

$contentTypes = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>
'@

$rels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>
'@

$workbook = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="MachineConfig2" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>
'@

$workbookRels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>
'@

$styles = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF475569"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD1D5DB"/></left>
      <right style="thin"><color rgb="FFD1D5DB"/></right>
      <top style="thin"><color rgb="FFD1D5DB"/></top>
      <bottom style="thin"><color rgb="FFD1D5DB"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
  </cellXfs>
</styleSheet>
'@

if (Test-Path $outXlsx) { Remove-Item $outXlsx -Force }

$zip = [System.IO.Compression.ZipFile]::Open($outXlsx, [System.IO.Compression.ZipArchiveMode]::Create)
function Add-ZipEntry($archive, $entryName, $text) {
    $entry = $archive.CreateEntry($entryName)
    $writer = New-Object System.IO.StreamWriter($entry.Open(), [System.Text.UTF8Encoding]::new($false))
    $writer.Write($text)
    $writer.Dispose()
}

Add-ZipEntry $zip "[Content_Types].xml" $contentTypes
Add-ZipEntry $zip "_rels/.rels" $rels
Add-ZipEntry $zip "xl/workbook.xml" $workbook
Add-ZipEntry $zip "xl/_rels/workbook.xml.rels" $workbookRels
Add-ZipEntry $zip "xl/styles.xml" $styles
Add-ZipEntry $zip "xl/worksheets/sheet1.xml" $sheetSb.ToString()
$zip.Dispose()

Write-Output "Created Excel file: $outXlsx with $($redStations.Count) red IP rows."

