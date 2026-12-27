; MOE Quick, a clean start (the owner, 2026-12-27: "remove every old copy of MOE Quick"): takes every copy of MOE Quick out of this
; user's CEP folder, whatever its folder is called, with the pages Adobe kept of it, then installs the Setup it carries.
; Only a folder whose manifest says it IS MOE Quick (or MOE Panels, which held it before) is removed; settings and other plugins stay.
;   makensis -DSETUP=<MOE-Quick-Setup.exe> -DVERSION=<version> -DOUT=<file.exe> tools/clean-quick.nsi
Unicode true
!include LogicLib.nsh
!include StrFunc.nsh
${StrStr}
Name "MOE Quick"
OutFile "${OUT}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ShowInstDetails nevershow
AutoCloseWindow true
Var N       ; copies removed
Var Kept    ; copies that need an administrator
Var Whose   ; 1 = $R0 is one of ours

Function Whose_
  StrCpy $Whose 0
  ClearErrors
  FileOpen $4 "$R0\CSXS\manifest.xml" r
  ${If} ${Errors}
    Return
  ${EndIf}
  loop:
    FileRead $4 $6
    IfErrors closed
    ${StrStr} $7 $6 'ExtensionBundleId="tv.madtomato.moe.quick"'
    ${StrStr} $8 $6 'ExtensionBundleId="tv.madtomato.moe.panels"'
    ${If} "$7$8" == ""
      Goto loop
    ${EndIf}
    StrCpy $Whose 1
  closed:
  FileClose $4
FunctionEnd

Function Remove_
  ; a link (a developer copy): the link goes, never what it points to
  System::Call 'kernel32::GetFileAttributes(t "$R0") i .r8'
  IntOp $9 $8 & 0x400
  ${If} $9 != 0
    RMDir "$R0"
  ${Else}
    RMDir /r "$R0"
  ${EndIf}
  ${If} ${FileExists} "$R0\CSXS\manifest.xml"
    StrCpy $Kept "$Kept$\r$\n$R0"
  ${Else}
    IntOp $N $N + 1
  ${EndIf}
FunctionEnd

Function .onInit
  SetShellVarContext current
  again:
  nsExec::ExecToStack '"$SYSDIR\cmd.exe" /c tasklist /FI "IMAGENAME eq AfterFX.exe" /NH'
  Pop $1
  Pop $2
  ${StrStr} $3 $2 "AfterFX.exe"
  ${If} $3 != ""
    IfSilent 0 +3
      SetErrorLevel 2
      Quit
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "اقفل After Effects الأول، وبعدها دوس Retry.$\r$\n$\r$\nClose After Effects, then press Retry." IDRETRY again
    Quit
  ${EndIf}
  MessageBox MB_OKCANCEL|MB_ICONQUESTION "هيتمسح كل نسخة قديمة من MOE Quick، وتتثبت ${VERSION} مكانها.$\r$\nإعداداتك وباقي الـ plugins مش هيتلمسوا.$\r$\n$\r$\nRemove every old copy of MOE Quick and install ${VERSION}?" /SD IDOK IDOK +2
  Quit
FunctionEnd

Section
  SetShellVarContext current
  InitPluginsDir
  ClearErrors
  File "/oname=$PLUGINSDIR\setup.exe" "${SETUP}"
  ${If} ${Errors}
    SetErrorLevel 3
    MessageBox MB_OK|MB_ICONSTOP "مفيش مساحة كفاية. متمسحش أي حاجة.$\r$\nNot enough space. Nothing was removed." /SD IDOK
    Quit
  ${EndIf}
  StrCpy $N 0
  StrCpy $Kept ""
  StrCpy $R1 "$APPDATA\Adobe\CEP\extensions"
  FindFirst $R2 $R3 "$R1\*"
  next:
    StrCmp $R3 "" done
    ${If} $R3 != "."
    ${AndIf} $R3 != ".."
      StrCpy $R0 "$R1\$R3"
      Call Whose_
      ${If} $Whose == 1
        Call Remove_
      ${EndIf}
    ${EndIf}
    FindNext $R2 $R3
    Goto next
  done:
  FindClose $R2
  ; copies for every user of the computer need an administrator: they are named, not touched
  StrCpy $R0 "$COMMONFILES32\Adobe\CEP\extensions\tv.madtomato.moe.quick"
  ${If} ${FileExists} "$R0\CSXS\manifest.xml"
    StrCpy $Kept "$Kept$\r$\n$R0"
  ${EndIf}
  StrCpy $R0 "$COMMONFILES64\Adobe\CEP\extensions\tv.madtomato.moe.quick"
  ${If} $COMMONFILES64 != $COMMONFILES32
  ${AndIf} ${FileExists} "$R0\CSXS\manifest.xml"
    StrCpy $Kept "$Kept$\r$\n$R0"
  ${EndIf}
  ; the pages Adobe kept of it (made again by itself)
  FindFirst $R2 $R3 "$TEMP\cep_cache\*tv.madtomato.moe.quick*"
  cache:
    StrCmp $R3 "" cached
    RMDir /r "$TEMP\cep_cache\$R3"
    FindNext $R2 $R3
    Goto cache
  cached:
  FindClose $R2

  ExecWait '"$PLUGINSDIR\setup.exe" /S' $0
  StrCpy $R0 "$APPDATA\Adobe\CEP\extensions\tv.madtomato.moe.quick"
  StrCpy $5 ""
  ClearErrors
  FileOpen $4 "$R0\CSXS\manifest.xml" r
  ${IfNot} ${Errors}
    read:
      FileRead $4 $6
      IfErrors readdone
      ${StrStr} $7 $6 'ExtensionBundleVersion="${VERSION}"'
      ${If} $7 == ""
        Goto read
      ${EndIf}
      StrCpy $5 1
    readdone:
    FileClose $4
  ${EndIf}
  ${If} $5 != 1
    SetErrorLevel 4
    MessageBox MB_OK|MB_ICONSTOP "النسخ القديمة اتمسحت، بس ${VERSION} متثبتتش. شغّل ملف الـ Setup العادي.$\r$\n$\r$\nThe old copies are gone, but ${VERSION} was not installed. Run the ordinary Setup." /SD IDOK
    Quit
  ${EndIf}
  ${If} $Kept != ""
    SetErrorLevel 5
    MessageBox MB_OK|MB_ICONEXCLAMATION "MOE Quick ${VERSION} اتثبتت، بس فاضل نسخة لازم تتمسح بصلاحية Administrator:$Kept$\r$\n$\r$\nThis copy needs an administrator to remove it." /SD IDOK
    Quit
  ${EndIf}
  SetErrorLevel 0
  MessageBox MB_OK|MB_ICONINFORMATION "تمام: اتمسح $N من النسخ القديمة، وMOE Quick ${VERSION} هي الوحيدة دلوقتي.$\r$\n$\r$\nDone: $N removed, MOE Quick ${VERSION} is installed." /SD IDOK
SectionEnd
