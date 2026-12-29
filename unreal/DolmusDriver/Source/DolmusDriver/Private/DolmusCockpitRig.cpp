#include "DolmusCockpitRig.h"
#include "Components/SceneComponent.h"
#include "Components/SceneCaptureComponent2D.h"

UDolmusCockpitRig::UDolmusCockpitRig(){ PrimaryComponentTick.bCanEverTick=true; }
void UDolmusCockpitRig::BeginPlay(){ Super::BeginPlay(); CacheRestPoses(); }
void UDolmusCockpitRig::CacheRestPoses(){
    const auto Rest=[](const USceneComponent* P){ return P ? P->GetRelativeRotation() : FRotator::ZeroRotator; };
    SteeringRest=Rest(SteeringPivot); GearRest=Rest(ShiftPivot); SpeedRest=Rest(SpeedNeedle); RpmRest=Rest(RpmNeedle); LeftRest=Rest(WiperLeft); RightRest=Rest(WiperRight);
    for (USceneCaptureComponent2D* Mirror : Mirrors) if(Mirror){ Mirror->bCaptureEveryFrame=false; Mirror->bCaptureOnMovement=false; }
}
void UDolmusCockpitRig::SetDrivingState(float SteeringInput,float SpeedKmh,float Rpm,int32 Gear,bool bWipers,bool bIgnition){
    TargetSteer=FMath::Clamp(SteeringInput,-1.f,1.f); TargetSpeed=FMath::Clamp(FMath::Abs(SpeedKmh),0.f,160.f); TargetRpm=FMath::Clamp(Rpm,0.f,6000.f);
    TargetGear=FMath::Clamp(Gear,-1,5); bWipe=bWipers; bEngine=bIgnition;
}
void UDolmusCockpitRig::TickComponent(float Dt,ELevelTick TickType,FActorComponentTickFunction* Fn){
    Super::TickComponent(Dt,TickType,Fn);
    CurrentSteer=FMath::FInterpTo(CurrentSteer,TargetSteer,Dt,12.f); CurrentSpeed=FMath::FInterpTo(CurrentSpeed,TargetSpeed,Dt,8.f); CurrentRpm=FMath::FInterpTo(CurrentRpm,bEngine?TargetRpm:0.f,Dt,8.f);
    if(SteeringPivot) SteeringPivot->SetRelativeRotation(SteeringRest+FRotator(0.f,0.f,CurrentSteer*SteeringDegrees));
    if(SpeedNeedle) SpeedNeedle->SetRelativeRotation(SpeedRest+FRotator(0.f,0.f,CurrentSpeed/160.f*270.f));
    if(RpmNeedle) RpmNeedle->SetRelativeRotation(RpmRest+FRotator(0.f,0.f,CurrentRpm/6000.f*270.f));
    if(ShiftPivot){ const float Row=TargetGear==0?0.f:((TargetGear%2)==0?-13.f:13.f); const float Column=TargetGear<0?18.f:TargetGear==0?0.f:(TargetGear<=2?-15.f:TargetGear<=4?0.f:15.f); ShiftPivot->SetRelativeRotation(FMath::RInterpTo(ShiftPivot->GetRelativeRotation(),GearRest+FRotator(Row,0.f,Column),Dt,12.f)); }
    if(bWipe) WiperPhase=FMath::Fmod(WiperPhase+Dt*4.f,2.f*PI); else WiperPhase=FMath::FInterpTo(WiperPhase,0.f,Dt,8.f);
    const float Sweep=(1.f-FMath::Cos(WiperPhase))*47.f;
    if(WiperLeft) WiperLeft->SetRelativeRotation(LeftRest+FRotator(0.f,Sweep,0.f));
    if(WiperRight) WiperRight->SetRelativeRotation(RightRest+FRotator(0.f,Sweep*.9f,0.f));
    MirrorElapsed+=Dt; if(MirrorHz>0.f && MirrorElapsed>=1.f/MirrorHz){MirrorElapsed=0.f; for(USceneCaptureComponent2D* Mirror:Mirrors) if(Mirror&&Mirror->TextureTarget) Mirror->CaptureScene();}
}
