#include "DolmusCollisionLibrary.h"
#include "DolmusCollisionCore.h"
#include "Components/BoxComponent.h"
#include "GameFramework/Actor.h"
#include "PhysicsEngine/BodyInstance.h"

namespace {
Dolmus::Traffic Convert(const FDolmusVehicleState& V){
    return {V.Id,V.Model,V.Direction<0?-1:1,V.Lane,V.TargetLane,V.Distance,FMath::Max(0.0,V.Speed),FMath::Max(0.0,V.Cruise)};
}
std::vector<Dolmus::Traffic> ConvertAll(const TArray<FDolmusVehicleState>& Vehicles){
    std::vector<Dolmus::Traffic> Result;Result.reserve(Vehicles.Num());
    for(const auto& V:Vehicles)Result.push_back(Convert(V));return Result;
}
}

void UDolmusCollisionLibrary::StepTraffic(TArray<FDolmusVehicleState>& Vehicles,double DeltaSeconds,TArray<FDolmusContact>& Contacts){
    Contacts.Reset();
    // Consume in bounded fixed-size substeps; never skip collision checks during lag.
    double Remaining=FMath::Clamp(DeltaSeconds,0.0,0.60);
    while(Remaining>Dolmus::Eps){
        const double Dt=FMath::Min(Remaining,0.05);Remaining-=Dt;
        const auto Snapshot=ConvertAll(Vehicles);
        std::vector<Dolmus::Body> Bodies;Bodies.reserve(Vehicles.Num());
        for(int32 I=0;I<Vehicles.Num();++I){
            const auto& V=Vehicles[I];const auto& T=Snapshot[I];double Speed=T.Speed,Lateral=V.LateralVelocity;
            if(V.Id!=Dolmus::PlayerId){
                const double Requested=Dolmus::FollowSpeed(T,Snapshot);
                Speed=FMath::Clamp(Requested,FMath::Max(0.0,Speed-Dt*9.5),Speed+Dt*2.3);
                Lateral=FMath::Abs(V.TargetLane-V.Lane)>0.015&&Dolmus::SafeLane(T,V.TargetLane,Snapshot)
                    ?FMath::Clamp((V.TargetLane-V.Lane)*0.9,-1.65,1.65):0.0;
            }
            Bodies.push_back(Dolmus::MakeBody(V.Id,V.Lane,V.Distance,V.Model,Lateral,Speed*T.Direction));
        }
        auto Solved=Dolmus::Solve(std::move(Bodies),Dt);
        for(int32 I=0;I<Vehicles.Num();++I){
            auto& V=Vehicles[I];const auto& B=Solved.Bodies[I];V.Lane=B.X;V.Distance=B.Z;
            V.Speed=FMath::Max(0.0,B.VZ*(V.Direction<0?-1:1));V.LateralVelocity=B.VX;
        }
        for(const auto& H:Solved.Contacts){
            FDolmusContact C;C.VehicleA=Solved.Bodies[H.A].Id;C.VehicleB=Solved.Bodies[H.B].Id;
            C.ImpactSpeed=H.Impact;C.BodyworkDamage=Dolmus::Damage(H.Impact);Contacts.Add(C);
        }
    }
}
bool UDolmusCollisionLibrary::CanChangeLane(const FDolmusVehicleState& Vehicle,double TargetLane,const TArray<FDolmusVehicleState>& Vehicles){
    return Dolmus::SafeLane(Convert(Vehicle),TargetLane,ConvertAll(Vehicles));
}
bool UDolmusCollisionLibrary::CanSpawnVehicle(const FDolmusVehicleState& Vehicle,const TArray<FDolmusVehicleState>& Vehicles){
    std::vector<Dolmus::Body> Existing;Existing.reserve(Vehicles.Num());
    for(const auto& V:Vehicles)Existing.push_back(Dolmus::MakeBody(V.Id,V.Lane,V.Distance,V.Model));
    return Dolmus::SafeSpawn(Dolmus::MakeBody(Vehicle.Id,Vehicle.Lane,Vehicle.Distance,Vehicle.Model),Existing);
}
void UDolmusCollisionLibrary::ConfigureVehicleCollider(UBoxComponent* Collider,int32 Model){
    if(!IsValid(Collider))return;
    const auto E=Dolmus::Footprint(Model);
    // Unreal axes: X forward, Y right, Z up. Metres -> centimetres.
    Collider->SetBoxExtent(FVector(E.Z*100.0,E.X*100.0,Model==Dolmus::PlayerId?125.0:100.0));
    Collider->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
    Collider->SetCollisionObjectType(ECC_Vehicle);
    Collider->SetCollisionResponseToAllChannels(ECR_Block);
    Collider->SetCollisionResponseToChannel(ECC_Camera,ECR_Ignore);
    Collider->BodyInstance.bUseCCD=true;
}
bool UDolmusCollisionLibrary::SweptMoveVehicle(AActor* Vehicle,const FVector& WorldDestination,FHitResult& Hit){
    Hit=FHitResult();
    if(!IsValid(Vehicle)||!IsValid(Vehicle->GetRootComponent()))return false;
    Vehicle->SetActorLocation(WorldDestination,true,&Hit,ETeleportType::None);
    return !Hit.bBlockingHit;
}
