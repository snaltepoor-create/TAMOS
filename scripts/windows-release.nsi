Unicode true
!include "MUI2.nsh"
!include "x64.nsh"

Name "TAMOS"
OutFile "${SETUP_FILE}"
InstallDir "$LOCALAPPDATA\Programs\TAMOS"
RequestExecutionLevel user
SetCompressor /SOLID lzma
CRCCheck force

VIProductVersion "${RELEASE_VERSION}.0"
VIAddVersionKey "ProductName" "TAMOS"
VIAddVersionKey "FileDescription" "TAMOS Windows Setup"
VIAddVersionKey "FileVersion" "${RELEASE_VERSION}"
VIAddVersionKey "ProductVersion" "${RELEASE_VERSION}"
VIAddVersionKey "CompanyName" "TAMOS"

!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\TAMOS.GitHub"

!insertmacro MUI_PAGE_LICENSE "${APP_DIR}\resources\app\LICENSE"
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\desktop\TAMOS.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Russian"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "TAMOS for Windows requires 64-bit Windows."
    Abort
  ${EndIf}
  SetShellVarContext current
  SetRegView 64
FunctionEnd

Function un.onInit
  SetShellVarContext current
  SetRegView 64
FunctionEnd

Section "TAMOS"
  SetOutPath "$INSTDIR\desktop"
  SetOverwrite on
  File /r "${APP_DIR}\*"
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\TAMOS (GitHub).lnk" "$INSTDIR\desktop\TAMOS.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "TAMOS"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${RELEASE_VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "TAMOS"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\desktop\TAMOS.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  ReadRegStr $0 HKCU "${UNINSTALL_KEY}" "InstallLocation"
  StrCmp $0 $INSTDIR +2
  Abort
  SetOutPath "$TEMP"
  RMDir /r "$INSTDIR\desktop"
  Delete "$SMPROGRAMS\TAMOS (GitHub).lnk"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
