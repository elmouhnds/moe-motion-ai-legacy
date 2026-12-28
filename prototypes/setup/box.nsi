; prototype of the one-window Setup: installs the locked + signed copy into a TEST folder name, for Wine only
Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!include LogicLib.nsh
!include nsDialogs.nsh
!include WinMessages.nsh
Name "MOE Animate"
Caption "MOE Animate"
OutFile "box-setup.exe"
RequestExecutionLevel user
InstallDir "$APPDATA\Adobe\CEP\extensions\tv.madtomato.moe.animate"
XPStyle on
ChangeUI all "${NSISDIR}\Contrib\UIs\modern.exe"
Var Pic
Var Img
Var Old
Var Hit
Page custom StartPage
Page instfiles "" RunShow RunLeave
Page custom DonePage
!macro FRAME id
  StrCpy $Old $Img
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\f\${id}.bmp", i 0, i 0, i 0, i 0x10) p .s'
  Pop $Img
  SendMessage $Pic ${STM_SETIMAGE} 0 $Img
  System::Call 'user32::UpdateWindow(p $Pic)'
  ${If} $Old != ""
    System::Call 'gdi32::DeleteObject(p $Old)'
  ${EndIf}
!macroend
!define FRAME "!insertmacro FRAME"
Function .onInit
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\f"
  File "f\*.bmp"
FunctionEnd
Function .onGUIInit
  System::Call 'user32::GetWindowLongW(p $HWNDPARENT, i -16) i .r0'
  IntOp $0 $0 & 0xFF37FFFF ; no caption, no frame
  System::Call 'user32::SetWindowLongW(p $HWNDPARENT, i -16, i r0)'
  System::Call 'user32::GetSystemMetrics(i 0) i .r1'
  System::Call 'user32::GetSystemMetrics(i 1) i .r2'
  IntOp $1 $1 - 680
  IntOp $1 $1 / 2
  IntOp $2 $2 - 420
  IntOp $2 $2 / 2
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r1, i r2, i 680, i 420, i 0x24)'
  ; Windows 11 rounds the corners; anything older ignores it
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'
  FindWindow $0 "#32770" "" $HWNDPARENT
  GetDlgItem $0 $HWNDPARENT 1018
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i 680, i 420, i 0x4)'
  System::Call 'user32::GetWindow(p $HWNDPARENT, i 5) p .r3'
  ${DoWhile} $3 P<> 0
    ShowWindow $3 ${SW_HIDE}
    System::Call 'user32::GetWindow(p r3, i 2) p .r3'
  ${Loop}
FunctionEnd
Function Hits ; $1..$4 = the button; $Hit = go | x | drag
  System::Call '*(i,i) p .r5'
  System::Call 'user32::GetCursorPos(p r5)'
  System::Call 'user32::ScreenToClient(p $HWNDPARENT, p r5)'
  System::Call '*$5(i .r6, i .r7)'
  System::Free $5
  StrCpy $Hit "drag"
  ${If} $6 >= $1
  ${AndIf} $6 <= $3
  ${AndIf} $7 >= $2
  ${AndIf} $7 <= $4
    StrCpy $Hit "go"
  ${ElseIf} $6 <= 46
  ${AndIf} $7 <= 46
    StrCpy $Hit "x"
  ${EndIf}
FunctionEnd
!macro PAGE id fn
  nsDialogs::Create 1018
  Pop $0
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i 680, i 420, i 0x4)'
  nsDialogs::CreateControl STATIC ${WS_VISIBLE}|${WS_CHILD}|0x0000000E|0x100 0 0 0 680 420 ""
  Pop $Pic
  StrCpy $Img ""
  ${FRAME} ${id}
  ${NSD_OnClick} $Pic ${fn}
!macroend
Function StartPage
  !insertmacro PAGE start StartClick
  nsDialogs::Show
FunctionEnd
Function StartClick
  Pop $0
  StrCpy $1 541
  StrCpy $2 235
  StrCpy $3 636
  StrCpy $4 285
  Call Hits
  ${If} $Hit == "go"
    SendMessage $HWNDPARENT 0x408 1 0
  ${ElseIf} $Hit == "x"
    SendMessage $HWNDPARENT ${WM_CLOSE} 0 0
  ${Else}
    System::Call 'user32::ReleaseCapture()'
    System::Call 'user32::PostMessageW(p $HWNDPARENT, i 0x112, i 0xF012, i 0)'
  ${EndIf}
FunctionEnd
Function RunShow
  FindWindow $0 "#32770" "" $HWNDPARENT
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i 680, i 420, i 0x4)'
  ${ForEach} $1 1000 1040 + 1
    GetDlgItem $2 $0 $1
    ${If} $2 <> 0
      ShowWindow $2 ${SW_HIDE}
    ${EndIf}
  ${Next}
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "", i 0x5000000E, i 0, i 0, i 680, i 420, p r0, p 0, p 0, p 0) p .s'
  Pop $Pic
  System::Call 'user32::SetWindowPos(p $Pic, p 0, i 0, i 0, i 680, i 420, i 0)'
  StrCpy $Img ""
  ${FRAME} run00
FunctionEnd
Function RunLeave
FunctionEnd
!macro STEP id
  ${FRAME} ${id}
  Sleep 45
!macroend
Section
  SetAutoClose true
  SetDetailsPrint none
  !insertmacro STEP run01
  !insertmacro STEP run02
  !insertmacro STEP run04
  !insertmacro STEP run06
  RMDir /r "$INSTDIR"
  SetOutPath "$INSTDIR"
  File /r "fin\*.*"
  !insertmacro STEP run08
  !insertmacro STEP run10
  !insertmacro STEP run12
  !insertmacro STEP run14
  !insertmacro STEP run15
  !insertmacro STEP run16
  !insertmacro STEP run17
  !insertmacro STEP run18
  !insertmacro STEP run19
  !insertmacro STEP run20
  Sleep 200
SectionEnd
Var N
Function DonePage
  !insertmacro PAGE done00 DoneClick
  StrCpy $N 0
  ${NSD_CreateTimer} Open 45
  nsDialogs::Show
FunctionEnd
Function Open
  IntOp $N $N + 1
  IntFmt $9 "%02d" $N
  StrCpy $Old $Img
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\f\done$9.bmp", i 0, i 0, i 0, i 0x10) p .s'
  Pop $Img
  SendMessage $Pic ${STM_SETIMAGE} 0 $Img
  System::Call 'gdi32::DeleteObject(p $Old)'
  ${If} $N >= 14
    ${NSD_KillTimer} Open
  ${EndIf}
FunctionEnd
Function DoneClick
  Pop $0
  StrCpy $1 431
  StrCpy $2 247
  StrCpy $3 636
  StrCpy $4 297
  Call Hits
  ${If} $Hit != "drag"
    SendMessage $HWNDPARENT ${WM_CLOSE} 0 0
  ${EndIf}
FunctionEnd
