#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "DolmusCockpitRig.generated.h"

class USceneComponent;
class USceneCaptureComponent2D;

// Bind authored cockpit meshes and pivots in a vehicle Blueprint. No brand logos or third-party models.
UCLASS(ClassGroup=(Dolmus), meta=(BlueprintSpawnableComponent))
class DOLMUSDRIVER_API UDolmusCockpitRig : public UActorComponent
{
    GENERATED_BODY()
public:
    UDolmusCockpitRig();
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit") TObjectPtr<USceneComponent> SteeringPivot;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit") TObjectPtr<USceneComponent> ShiftPivot;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit") TObjectPtr<USceneComponent> SpeedNeedle;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit") TObjectPtr<USceneComponent> RpmNeedle;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit") TObjectPtr<USceneComponent> WiperLeft;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit") TObjectPtr<USceneComponent> WiperRight;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Aynalar") TArray<TObjectPtr<USceneCaptureComponent2D>> Mirrors;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Aynalar", meta=(ClampMin="0", ClampMax="60")) float MirrorHz = 15.f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Dolmuş|Kokpit", meta=(ClampMin="90", ClampMax="1080")) float SteeringDegrees = 450.f;
    UFUNCTION(BlueprintCallable, Category="Dolmuş|Kokpit") void SetDrivingState(float SteeringInput, float SpeedKmh, float Rpm, int32 Gear, bool bWipers, bool bIgnition);
    UFUNCTION(BlueprintCallable, Category="Dolmuş|Kokpit") void CacheRestPoses();
    virtual void BeginPlay() override;
    virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;
private:
    FRotator SteeringRest, GearRest, SpeedRest, RpmRest, LeftRest, RightRest;
    float TargetSteer=0.f, TargetSpeed=0.f, TargetRpm=0.f, CurrentSteer=0.f, CurrentSpeed=0.f, CurrentRpm=0.f;
    float MirrorElapsed=0.f, WiperPhase=0.f;
    int32 TargetGear=0;
    bool bWipe=false, bEngine=false;
};
