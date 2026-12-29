#pragma once
#include "CoreMinimal.h"
#include "Engine/HitResult.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "DolmusCollisionLibrary.generated.h"
class UBoxComponent;
class AActor;
USTRUCT(BlueprintType)
struct FDolmusVehicleState
{
    GENERATED_BODY()
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") int32 Id=-1;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") int32 Model=-1;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") int32 Direction=1;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") double Lane=5.1;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") double TargetLane=5.1;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") double Distance=0;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") double Speed=0;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") double Cruise=0;
    UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Dolmuş|Fizik") double LateralVelocity=0;
};
USTRUCT(BlueprintType)
struct FDolmusContact
{
    GENERATED_BODY()
    UPROPERTY(BlueprintReadOnly,Category="Dolmuş|Fizik") int32 VehicleA=-1;
    UPROPERTY(BlueprintReadOnly,Category="Dolmuş|Fizik") int32 VehicleB=-1;
    UPROPERTY(BlueprintReadOnly,Category="Dolmuş|Fizik") double ImpactSpeed=0;
    UPROPERTY(BlueprintReadOnly,Category="Dolmuş|Fizik") int32 BodyworkDamage=0;
};
UCLASS()
class DOLMUSDRIVER_API UDolmusCollisionLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()
public:
    /** Fixed-step traffic update (units metres, seconds, m/s). Id -1 is the player. */
    UFUNCTION(BlueprintCallable,Category="Dolmuş|Fizik")
    static void StepTraffic(UPARAM(ref) TArray<FDolmusVehicleState>& Vehicles,double DeltaSeconds,TArray<FDolmusContact>& Contacts);
    UFUNCTION(BlueprintPure,Category="Dolmuş|Fizik")
    static bool CanChangeLane(const FDolmusVehicleState& Vehicle,double TargetLane,const TArray<FDolmusVehicleState>& Vehicles);
    UFUNCTION(BlueprintPure,Category="Dolmuş|Fizik")
    static bool CanSpawnVehicle(const FDolmusVehicleState& Vehicle,const TArray<FDolmusVehicleState>& Vehicles);
    /** The collision box must be the actor's root for SweptMoveVehicle. */
    UFUNCTION(BlueprintCallable,Category="Dolmuş|Fizik")
    static void ConfigureVehicleCollider(UBoxComponent* Collider,int32 Model);
    UFUNCTION(BlueprintCallable,Category="Dolmuş|Fizik")
    static bool SweptMoveVehicle(AActor* Vehicle,const FVector& WorldDestination,FHitResult& Hit);
};
