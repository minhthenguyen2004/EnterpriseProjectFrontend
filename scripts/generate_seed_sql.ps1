# PowerShell Script to convert Automation Line Database CSV files into MySQL seed_data.sql

$csvFolder = "d:\EnterpriseProjectFrontend\enterprise-project-frontend\src\backend\EnterpriseProject\src\main\java\com\example\EnterpriseProject\docs\Automation Line Database"
$outputFile = "d:\EnterpriseProjectFrontend\enterprise-project-frontend\src\backend\EnterpriseProject\src\main\resources\seed_data.sql"
$outputFile2 = "d:\EnterpriseProjectFrontend\enterprise-project-frontend\md\seed_data.sql"

$tableMapping = [ordered]@{
    "ErrorConfigs.csv"         = "error_configs"
    "ProductConfigs.csv"       = "product_configs"
    "StepConfigs.csv"          = "step_configs"
    "CarrierConfigs.csv"       = "carrier_configs"
    "ScrewConfigs.csv"         = "screw_configs"
    "PressFitConfigs.csv"      = "press_fit_configs"
    "UphConfigs.csv"           = "uph_configs"
    "Carriers.csv"             = "carriers"
    "CarrierInspectionLogs.csv"= "carrier_inspection_logs"
    "SnDetails.csv"            = "sn_details"
    "SnDetailsDatas.csv"       = "sn_details_datas"
    "PrecheckStatus.csv"       = "precheck_status"
    "PrecheckStatusDatas.csv"  = "precheck_status_datas"
    "LinkCarriers.csv"         = "link_carriers"
    "LinkCarrierDatas.csv"     = "link_carrier_datas"
    "CarrierSwapHistory.csv"   = "carrier_swap_history"
    "AoiDatas.csv"             = "aoi_datas"
    "ScrewDatas.csv"           = "screw_datas"
    "PressFitDatas.csv"        = "press_fit_datas"
    "VibrationData.csv"        = "vibration_data"
    "ExtentDatas.csv"          = "extent_datas"
    "MachineStatus.csv"        = "machine_status"
    "MachineStatusHistory.csv" = "machine_status_history"
    "ActionLogs.csv"           = "action_logs"
    "ErrorLogs.csv"            = "error_logs"
}

function ToSnakeCase($name) {
    if (-not $name) { return "" }
    switch ($name) {
        "IsSFC" { return "is_sfc" }
        "ResolveCarrierFromSN" { return "resolve_carrier_from_sn" }
        "IdSNDetail" { return "id_sn_detail" }
        "IdSnDetail" { return "id_sn_detail" }
        "IdKey" { return "id_key" }
        "IdPrecheck" { return "id_precheck" }
        "IdLinkCarrier" { return "id_link_carrier" }
        "IdMachineStatus" { return "id_machine_status" }
        "IPAddress" { return "ip_address" }
        "IpAddress" { return "ip_address" }
        "MO" { return "mo" }
        "Mo" { return "mo" }
        "FOV" { return "fov" }
        "Fov" { return "fov" }
        "AOI" { return "aoi" }
        "UPH" { return "uph" }
    }
    $s = $name -creplace '(?<!^)(?=[A-Z])', '_'
    $s = $s.ToLower()
    $s = $s -replace 's_f_c', 'sfc'
    $s = $s -replace 's_n', 'sn'
    $s = $s -replace 'i_p', 'ip'
    $s = $s -replace 'u_p_h', 'uph'
    $s = $s -replace 'm_o', 'mo'
    return $s
}

$sb = [System.Text.StringBuilder]::new()
[void]$sb.AppendLine("-- ========================================================")
[void]$sb.AppendLine("-- FOXCONN & NVIDIA AUTOMATION LINE MANAGEMENT SYSTEM")
[void]$sb.AppendLine("-- SEED DATA FROM AUTOMATION LINE DATABASE (25 TABLES)")
[void]$sb.AppendLine("-- Generated Date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')")
[void]$sb.AppendLine("-- ========================================================")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("SET FOREIGN_KEY_CHECKS = 0;")
[void]$sb.AppendLine("")

foreach ($kv in $tableMapping.GetEnumerator()) {
    $csvFile = Join-Path $csvFolder $kv.Key
    $tableName = $kv.Value

    if (-not (Test-Path $csvFile)) { continue }

    $rows = Import-Csv -Path $csvFile -Encoding UTF8
    if ($rows.Count -eq 0) { continue }

    [void]$sb.AppendLine("-- Table: $tableName ($($rows.Count) rows)")
    
    # Get column names
    $rawCols = $rows[0].psobject.Properties.Name
    $cols = @()
    foreach ($col in $rawCols) {
        $cols += ToSnakeCase($col)
    }
    $colListStr = ($cols -join ", ")

    foreach ($row in $rows) {
        $vals = @()
        for ($i = 0; $i -lt $rawCols.Count; $i++) {
            $rawCol = $rawCols[$i]
            $snakeCol = $cols[$i]
            $val = $row.$rawCol
            $isEnumFlag = ($tableName -eq "step_configs" -and $snakeCol -in @("allow_carrier_swap", "resolve_carrier_from_sn", "is_sfc_station", "allow_fail", "sfc_only_pass", "is_sfc_pre_check")) -or
                          ($tableName -eq "press_fit_configs" -and $snakeCol -in @("is_require", "is_active")) -or
                          ($tableName -eq "precheck_status" -and $snakeCol -eq "is_pre_check")
            if ($null -eq $val -or $val -eq '') {
                $vals += "NULL"
            } elseif ($val -eq 'true' -or $val -eq 'TRUE') {
                $vals += if ($isEnumFlag) { "'TRUE'" } else { "TRUE" }
            } elseif ($val -eq 'false' -or $val -eq 'FALSE') {
                $vals += if ($isEnumFlag) { "'FALSE'" } else { "FALSE" }
            } elseif ($val -match '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}') {
                # Format ISO datetime to MySQL format: 'YYYY-MM-DD HH:MM:SS.mmm'
                $dtStr = $val.Replace('T', ' ')
                $vals += "'$dtStr'"
            } elseif ($val -match '^-?\d+(\.\d+)?$') {
                $vals += $val
            } else {
                $escaped = $val.Replace("'", "''")
                $vals += "'$escaped'"
            }
        }
        $valListStr = ($vals -join ", ")
        [void]$sb.AppendLine("INSERT INTO $tableName ($colListStr) VALUES ($valListStr);")
    }
    [void]$sb.AppendLine("")
}

[void]$sb.AppendLine("SET FOREIGN_KEY_CHECKS = 1;")
[void]$sb.AppendLine("")

$content = $sb.ToString()
[System.IO.File]::WriteAllText($outputFile, $content, [System.Text.Encoding]::UTF8)
[System.IO.File]::WriteAllText($outputFile2, $content, [System.Text.Encoding]::UTF8)
Write-Output "Successfully generated seed SQL: $outputFile and $outputFile2"
