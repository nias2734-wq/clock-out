; clock-out 설치 창 그림 맞추기 (package.json build.nsis.include)
; NSIS 기본 동작은 그림을 칸 크기로 단순 확대·축소해 계단 현상이 생기고, 칸 비율이 언어마다 달라(영어 164x314 · 한국어 191x290) 그림이 찌그러진다.
; 여기서는 3배 원본(scripts/installer-art.py)을 칸 비율에 맞게 가장자리를 잘라 HALFTONE 으로 줄여 넣는다.

!include LogicLib.nsh

!define CLOCKOUT_SIDEBAR_W 600  ; build/installerSidebar.bmp 크기
!define CLOCKOUT_SIDEBAR_H 960
!define CLOCKOUT_HEADER_W 600   ; build/installerHeader.bmp 크기
!define CLOCKOUT_HEADER_H 180

Var clockOut.Ctl     ; 그림을 넣을 컨트롤
Var clockOut.Path    ; 원본 그림 파일
Var clockOut.W       ; 원본 너비
Var clockOut.H       ; 원본 높이
Var clockOut.Result  ; 새로 넣은 비트맵, 실패하면 0
Var clockOut.Old     ; 컨트롤에서 빠진 이전 비트맵

!macro clockOutFitFunction UN
  Function ${UN}clockOutFit
    System::Store "s"
    StrCpy $clockOut.Result 0
    StrCpy $clockOut.Old 0
    ; 1. 칸 크기 (화면 배율이 반영된 실제 픽셀)
    System::Call 'USER32::GetClientRect(p$clockOut.Ctl,@r1)'
    System::Call '*$1(i,i,i.r2,i.r3)'
    ${If} $2 > 0
    ${AndIf} $3 > 0
      ; 2. 칸이 원본보다 옆으로 넓으면 위아래를, 아니면 좌우를 똑같이 잘라 비율을 맞춤
      IntOp $4 $2 * $clockOut.H
      IntOp $5 $3 * $clockOut.W
      ${If} $4 > $5
        StrCpy $6 $clockOut.W
        IntOp $7 $clockOut.W * $3
        IntOp $7 $7 / $2
        StrCpy $8 0
        IntOp $9 $clockOut.H - $7
        IntOp $9 $9 / 2
      ${Else}
        StrCpy $7 $clockOut.H
        IntOp $6 $clockOut.H * $2
        IntOp $6 $6 / $3
        IntOp $8 $clockOut.W - $6
        IntOp $8 $8 / 2
        StrCpy $9 0
      ${EndIf}
      ; 3. 원본을 읽어 칸 크기 비트맵에 HALFTONE(4) 으로 줄여 그림
      StrCpy $1 $clockOut.Path
      System::Call 'USER32::LoadImage(p0,tr1,i0,i0,i0,i0x10)p.R0'
      ${If} $R0 P<> 0
        System::Call 'USER32::GetDC(p0)p.R1'
        System::Call 'GDI32::CreateCompatibleDC(pR1)p.R2'
        System::Call 'GDI32::CreateCompatibleDC(pR1)p.R3'
        System::Call 'GDI32::CreateCompatibleBitmap(pR1,ir2,ir3)p.R4'
        System::Call 'GDI32::SelectObject(pR2,pR0)p.R5'
        System::Call 'GDI32::SelectObject(pR3,pR4)p.R6'
        System::Call 'GDI32::SetStretchBltMode(pR3,i4)'
        System::Call 'GDI32::SetBrushOrgEx(pR3,i0,i0,p0)'
        System::Call 'GDI32::StretchBlt(pR3,i0,i0,ir2,ir3,pR2,ir8,ir9,ir6,ir7,i0x00CC0020)'
        System::Call 'GDI32::SelectObject(pR2,pR5)'
        System::Call 'GDI32::SelectObject(pR3,pR6)'
        System::Call 'GDI32::DeleteDC(pR2)'
        System::Call 'GDI32::DeleteDC(pR3)'
        System::Call 'USER32::ReleaseDC(p0,pR1)'
        System::Call 'GDI32::DeleteObject(pR0)'
        ; 4. 컨트롤에 넣음: 0x172 = STM_SETIMAGE, 0x173 = STM_GETIMAGE, 0 = IMAGE_BITMAP
        SendMessage $clockOut.Ctl 0x172 0 $R4 $clockOut.Old
        SendMessage $clockOut.Ctl 0x173 0 0 $R7
        ; 컨트롤이 사본을 만들었으면 우리 것은 지우고 사본을 결과로 씀
        ${If} $R7 P<> $R4
          System::Call 'GDI32::DeleteObject(pR4)'
        ${EndIf}
        StrCpy $clockOut.Result $R7
      ${EndIf}
    ${EndIf}
    System::Store "l"
  FunctionEnd
!macroend

; 왼쪽 칸 그림 교체: MUI 가 페이지를 떠날 때 지우는 변수(BITMAPVAR)에 새 비트맵을 넣어 둠
!macro clockOutFitSidebar UN CTL BITMAPVAR
  StrCpy $clockOut.Ctl ${CTL}
  StrCpy $clockOut.Path "$PLUGINSDIR\modern-wizard.bmp"
  StrCpy $clockOut.W ${CLOCKOUT_SIDEBAR_W}
  StrCpy $clockOut.H ${CLOCKOUT_SIDEBAR_H}
  Call ${UN}clockOutFit
  ${If} $clockOut.Result P<> 0
    System::Call 'GDI32::DeleteObject(p${BITMAPVAR})'
    StrCpy ${BITMAPVAR} $clockOut.Result
  ${EndIf}
!macroend

; 오른쪽 위 칸 그림 교체: 이전 그림은 SetBrandingImage 가 만든 것이라 다른 곳에서 지우지 않음
!macro clockOutFitHeader UN
  GetDlgItem $clockOut.Ctl $HWNDPARENT 1046
  StrCpy $clockOut.Path "$PLUGINSDIR\modern-header.bmp"
  StrCpy $clockOut.W ${CLOCKOUT_HEADER_W}
  StrCpy $clockOut.H ${CLOCKOUT_HEADER_H}
  Call ${UN}clockOutFit
  ${If} $clockOut.Old P<> 0
    System::Call 'GDI32::DeleteObject(p$clockOut.Old)'
  ${EndIf}
!macroend

!ifndef BUILD_UNINSTALLER
  !insertmacro clockOutFitFunction ""

  !define MUI_CUSTOMFUNCTION_GUIINIT clockOutGuiInit
  Function clockOutGuiInit
    !insertmacro clockOutFitHeader ""
  FunctionEnd

  ; electron-builder 의 기본 완료 화면(assistedInstaller.nsh)과 같고, 그림 교체 함수만 더함
  !macro customFinishPage
    !ifndef HIDE_RUN_AFTER_FINISH
      Function StartApp
        ${if} ${isUpdated}
          StrCpy $1 "--updated"
        ${else}
          StrCpy $1 ""
        ${endif}
        ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
      FunctionEnd

      !define MUI_FINISHPAGE_RUN
      !define MUI_FINISHPAGE_RUN_FUNCTION "StartApp"
    !endif
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW clockOutFinishShow
    !insertmacro MUI_PAGE_FINISH

    Function clockOutFinishShow
      !insertmacro clockOutFitSidebar "" $mui.FinishPage.Image $mui.FinishPage.Image.Bitmap
    FunctionEnd
  !macroend
!else
  !insertmacro clockOutFitFunction "un."

  !define MUI_CUSTOMFUNCTION_UNGUIINIT un.clockOutGuiInit
  Function un.clockOutGuiInit
    !insertmacro clockOutFitHeader "un."
  FunctionEnd

  !macro customUnWelcomePage
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW un.clockOutWelcomeShow
    !insertmacro MUI_UNPAGE_WELCOME

    Function un.clockOutWelcomeShow
      !insertmacro clockOutFitSidebar "un." $mui.WelcomePage.Image $mui.WelcomePage.Image.Bitmap
    FunctionEnd
  !macroend

  ; 이 자리 바로 다음이 제거 완료 화면(MUI_UNPAGE_FINISH)이라 그 화면에 그림 교체 함수를 붙임
  !macro customUninstallPage
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW un.clockOutFinishShow
  !macroend

  ; MUI 변수($mui.FinishPage.*)는 이 파일보다 뒤에서 선언되므로 쓸 수 없음
  ; → 페이지 대화상자의 첫 컨트롤(1200, MUI 가 가장 먼저 만드는 그림 칸)을 직접 찾음
  ; 이전 그림은 MUI 가 페이지를 떠날 때 지움
  Function un.clockOutFinishShow
    FindWindow $0 "#32770" "" $HWNDPARENT
    GetDlgItem $clockOut.Ctl $0 1200
    StrCpy $clockOut.Path "$PLUGINSDIR\modern-wizard.bmp"
    StrCpy $clockOut.W ${CLOCKOUT_SIDEBAR_W}
    StrCpy $clockOut.H ${CLOCKOUT_SIDEBAR_H}
    Call un.clockOutFit
  FunctionEnd
!endif
