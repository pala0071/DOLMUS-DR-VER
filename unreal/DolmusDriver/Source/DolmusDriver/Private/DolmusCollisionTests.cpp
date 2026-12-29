#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "DolmusCollisionCore.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FDolmusSweptCollisionTest,"Dolmus.Faz1.SurekliCarpisma",
    EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FDolmusSweptCollisionTest::RunTest(const FString& Parameters)
{
    auto R=Dolmus::Solve({Dolmus::MakeBody(-1,5.1,0,-1,0,45),Dolmus::MakeBody(1,5.1,20,1)},1);
    TestFalse(TEXT("Oyuncu diğer aracın içine geçmemeli"),Dolmus::Overlap(R.Bodies[0],R.Bodies[1]));
    TestTrue(TEXT("Çarpışma algılanmalı"),!R.Contacts.empty());
    if(!R.Contacts.empty())TestTrue(TEXT("Kaporta hasarı hesaplanmalı"),Dolmus::Damage(R.Contacts[0].Impact)>0);
    return true;
}
#endif
