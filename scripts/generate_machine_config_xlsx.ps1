# Generate MachineConfigs.xlsx from MachineStatus.csv using pure .NET System.IO.Compression (OOXML)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$csvPath = "d:\EnterpriseProjectFrontend\enterprise-project-frontend\src\backend\EnterpriseProject\src\main\java\com\example\EnterpriseProject\docs\Automation Line Database\MachineStatus.csv"
$outXlsx = "d:\EnterpriseProjectFrontend\enterprise-project-frontend\src\backend\EnterpriseProject\src\main\java\com\example\EnterpriseProject\docs\Automation Line Database\MachineConfigs.xlsx"

$rows = Import-Csv -Path $csvPath -Encoding UTF8 | Sort-Object ProductName, ProductType, {[int]$_.Step}, MachineName

# MachineConfig columns (21 columns matching MachineConfig.java)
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

$colWidths = @(8, 12, 10, 8, 16, 16, 12, 24, 8, 15, 18, 26, 48, 12, 14, 18, 16, 22, 24, 22, 22)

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

# Build sheet1.xml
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

# Header row (Row 1)
[void]$sheetSb.AppendLine('    <row r="1" ht="24" customHeight="1">')
for ($c = 0; $c -lt $headers.Count; $c++) {
    $ref = (Get-ColLetter ($c + 1)) + "1"
    $hName = Escape-Xml $headers[$c]
    # Style 1 = General Info Header (Navy Blue), Style 2 = Config Header (Slate Gray)
    $styleIdx = if ($c -ge 13 -and $c -le 18) { 2 } else { 1 }
    [void]$sheetSb.AppendLine("      <c r=`"$ref`" t=`"inlineStr`" s=`"$styleIdx`"><is><t>$hName</t></is></c>")
}
[void]$sheetSb.AppendLine('    </row>')

# Data rows
$rowIdx = 2
foreach ($r in $rows) {
    $createDt = if ($r.CreateDate) { $r.CreateDate.Replace("T", " ") } else { "" }
    $updateDt = if ($r.UpdateDate) { $r.UpdateDate.Replace("T", " ") } else { "" }
    $hostName = "$($r.ProductName)-$($r.ProductType)-$($r.MachineName)"
    $desc = "$($r.MachineName) - $($r.GroupName) ($($r.ProductName)/$($r.ProductType) Step $($r.Step))"

    $vals = @(
        $r.Id,           # id
        "NVIDIA",        # customer
        "F12",           # factory
        "2F",            # floor
        $r.ProductName,  # product_name
        $r.ProductType,  # product_type
        $r.LineName,     # line_name
        $r.GroupName,    # group_name
        $r.Step,         # step
        $r.MachineName,  # machine_name
        $r.IpAddress,    # station_ip
        $hostName,       # host_name
        $desc,           # description
        "",              # is_active (config - blank)
        "",              # is_auto_line (config - blank)
        "",              # is_sfc_pre_check (config - blank)
        "",              # is_sfc_station (config - blank)
        "",              # send_sfc_on_pass_only (config - blank)
        "",              # allow_fail_pass_through (config - blank)
        $createDt,       # create_date
        $updateDt        # update_date
    )

    [void]$sheetSb.AppendLine("    <row r=`"$rowIdx`">")
    for ($c = 0; $c -lt $vals.Count; $c++) {
        $ref = (Get-ColLetter ($c + 1)) + $rowIdx
        $val = $vals[$c]
        if ($val -eq "" -or $null -eq $val) {
            [void]$sheetSb.AppendLine("      <c r=`"$ref`" s=`"3`"/>")
        } elseif (($c -eq 0 -or $c -eq 8) -and ($val -match '^\d+$')) {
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
    <sheet name="MachineConfigs" sheetId="1" r:id="rId1"/>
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

Write-Output "Created Excel file: $outXlsx with $($rows.Count) rows."

